import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.io.PrintStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.JavaCompiler;
import javax.tools.JavaFileObject;
import javax.tools.SimpleJavaFileObject;
import javax.tools.FileObject;
import javax.tools.JavaFileManager;
import javax.tools.ForwardingJavaFileManager;
import javax.tools.StandardJavaFileManager;
import javax.tools.ToolProvider;
import com.sun.source.tree.ClassTree;
import com.sun.source.tree.CompilationUnitTree;
import com.sun.source.tree.MethodTree;
import com.sun.source.tree.Tree;
import com.sun.source.util.JavacTask;
import com.sun.source.util.TreeScanner;
import com.sun.source.util.Trees;

// syntax/inventory never execute product code. compile-run is for isolated tests only.
public class JavaAudit {
    static class ByteCode extends SimpleJavaFileObject {
        final ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ByteCode(String name) { super(URI.create("mem:///" + name.replace('.', '/') + ".class"), Kind.CLASS); }
        public OutputStream openOutputStream() { return bytes; }
    }
    static class TextFile extends SimpleJavaFileObject {
        private final String content;
        TextFile(String name, String content) {
            super(URI.create("string:///" + name), Kind.SOURCE);
            this.content = content;
        }
        public CharSequence getCharContent(boolean ignoreEncodingErrors) { return content; }
    }

    static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': b.append("\\r"); break;
                case '\t': b.append("\\t"); break;
                default: if (c < 32) b.append(String.format("\\u%04x", (int)c)); else b.append(c);
            }
        }
        return b.append('"').toString();
    }
    static String json(Object obj) {
        if (obj == null) return "null";
        if (obj instanceof String) return quote((String)obj);
        if (obj instanceof Number || obj instanceof Boolean) return obj.toString();
        if (obj instanceof Map) {
            List<String> entries = new ArrayList<>();
            ((Map<?, ?>)obj).forEach((k, v) -> entries.add(quote(k.toString()) + ":" + json(v)));
            return "{" + String.join(",", entries) + "}";
        }
        if (obj instanceof Iterable) {
            List<String> values = new ArrayList<>();
            for (Object value : (Iterable<?>)obj) values.add(json(value));
            return "[" + String.join(",", values) + "]";
        }
        throw new IllegalArgumentException("Unsupported JSON value");
    }

    public static void main(String[] args) throws Exception {
        boolean execute = args.length == 4 && args[0].equals("compile-run");
        if (!execute && (args.length != 3 || !(args[0].equals("syntax") || args[0].equals("inventory")))) {
            System.err.println("JavaAudit syntax <release> <basename.java> | inventory <release> <root> | compile-run <release> <root> <main>; UTF-8 stdin");
            System.exit(2);
        }
        int release = Integer.parseInt(args[1]);
        JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
        if (compiler == null) throw new IllegalStateException("A full JDK is required");
        DiagnosticCollector<JavaFileObject> diagnostics = new DiagnosticCollector<>();
        Map<String, Integer> kinds = new LinkedHashMap<>();
        Map<String, List<Object>> examples = new LinkedHashMap<>();
        List<Object> files = new ArrayList<>();
        Map<String, ByteCode> bytecode = new LinkedHashMap<>();
        Map<String, Object> execution = new LinkedHashMap<>();
        try (StandardJavaFileManager manager = compiler.getStandardFileManager(diagnostics, null, StandardCharsets.UTF_8)) {
            JavaFileManager output = execute ? new ForwardingJavaFileManager<StandardJavaFileManager>(manager) {
                @Override public JavaFileObject getJavaFileForOutput(Location location, String className, JavaFileObject.Kind kind, FileObject sibling) {
                    ByteCode value = new ByteCode(className); bytecode.put(className, value); return value;
                }
            } : manager;
            List<JavaFileObject> inputs = new ArrayList<>();
            if (args[0].equals("syntax")) {
                if (!args[2].matches("[A-Za-z_$][A-Za-z0-9_$]*\\.java")) throw new IllegalArgumentException("Invalid file name");
                inputs.add(new TextFile(args[2], new String(System.in.readAllBytes(), StandardCharsets.UTF_8)));
            } else {
                Path root = Path.of(args[2]).toRealPath();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        if (line.isBlank()) continue;
                        Path file = root.resolve(line).normalize();
                        if (!file.startsWith(root) || Files.isSymbolicLink(file) || !file.toRealPath().startsWith(root)) throw new IllegalArgumentException("Invalid input path");
                        for (JavaFileObject input : manager.getJavaFileObjects(file)) inputs.add(input);
                    }
                }
            }
            JavacTask task = (JavacTask)compiler.getTask(null, output, diagnostics, Arrays.asList("-proc:none", "--release", String.valueOf(release), "-Xlint:none"), null, inputs);
            Trees trees = Trees.instance(task);
            for (CompilationUnitTree unit : task.parse()) {
                Map<String, Integer> counts = new LinkedHashMap<>();
                List<Object> classes = new ArrayList<>();
                String file = unit.getSourceFile().getName().replace('\\', '/');
                new TreeScanner<Void, Void>() {
                    @Override public Void scan(Tree tree, Void unused) {
                        if (tree != null) {
                            String kind = tree.getKind().name();
                            kinds.merge(kind, 1, Integer::sum);
                            counts.merge(kind, 1, Integer::sum);
                            List<Object> rows = examples.computeIfAbsent(kind, k -> new ArrayList<>());
                            if (rows.size() < 3) {
                                long pos = trees.getSourcePositions().getStartPosition(unit, tree);
                                rows.add(Map.of("file", file, "line", pos < 0 ? 0 : unit.getLineMap().getLineNumber(pos)));
                            }
                        }
                        return super.scan(tree, unused);
                    }
                    @Override public Void visitClass(ClassTree tree, Void unused) {
                        classes.add(Map.of("name", tree.getSimpleName().toString(), "kind", tree.getKind().name(), "methods", tree.getMembers().stream().filter(member -> member instanceof MethodTree).count()));
                        return super.visitClass(tree, unused);
                    }
                }.scan(unit, null);
                files.add(Map.of("file", file, "package", unit.getPackageName() == null ? "" : unit.getPackageName().toString(), "classes", classes, "kinds", counts));
            }
            if (execute) {
                task.analyze();
                for (JavaFileObject ignored : task.generate()) { }
                if (diagnostics.getDiagnostics().stream().noneMatch(d -> d.getKind() == Diagnostic.Kind.ERROR)) {
                    ClassLoader loader = new ClassLoader(JavaAudit.class.getClassLoader()) {
                        @Override protected Class<?> findClass(String name) throws ClassNotFoundException {
                            ByteCode code = bytecode.get(name);
                            if (code == null) throw new ClassNotFoundException(name);
                            byte[] bytes = code.bytes.toByteArray(); return defineClass(name, bytes, 0, bytes.length);
                        }
                    };
                    ByteArrayOutputStream captured = new ByteArrayOutputStream();
                    PrintStream original = System.out;
                    try (PrintStream capture = new PrintStream(captured, true, StandardCharsets.UTF_8)) {
                        System.setOut(capture);
                        Class.forName(args[3], true, loader).getMethod("main", String[].class).invoke(null, (Object)new String[0]);
                    } finally { System.setOut(original); }
                    execution.put("main", args[3]); execution.put("stdout", captured.toString(StandardCharsets.UTF_8));
                    execution.put("compiledClasses", bytecode.size()); execution.put("classFilesWritten", 0);
                }
            }
        }
        List<Object> errors = new ArrayList<>();
        for (Diagnostic<? extends JavaFileObject> diagnostic : diagnostics.getDiagnostics()) {
            if (diagnostic.getKind() == Diagnostic.Kind.ERROR) errors.add(Map.of("file", diagnostic.getSource() == null ? "" : diagnostic.getSource().getName(), "line", diagnostic.getLineNumber(), "message", diagnostic.getMessage(java.util.Locale.ROOT)));
        }
        Map<String,Object> result = new LinkedHashMap<>();
        result.put("format", "java-compiler-parse");result.put("version", 1);result.put("release", release);result.put("success", errors.isEmpty());result.put("errors", errors);result.put("files", files);result.put("kinds", kinds);result.put("examples", examples);result.put("execution", execution);
        System.out.println(json(result));
        if (!errors.isEmpty()) System.exit(1);
    }
}
