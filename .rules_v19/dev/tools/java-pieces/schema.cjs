'use strict';

// Closed input contracts. Templates are loaded from the pinned reference MDs.
const specs = {};
function add(id, category, group, slots, template, purpose) { specs[id] = { id, version: '1.0', category, group, slots, template, purpose }; }
const a = add;
a('java_file_001', 'file', 'file', { headers: 'list:comment', package: 'def:qualified?', imports: 'list:import', types: 'list:class' }, '<headers><package>\n<imports>\n<types>', '更新ヘッダー・package・import・型の順に組み立てるファイル');
a('java_import_001', 'import', 'file', { name: 'def:qualified', static: 'boolean', wildcard: 'boolean' }, 'import <static><name><wildcard>;', '通常import／static import／ワイルドカードを固定選択する');
a('java_class_001', 'class', 'file', { name: 'def:identifier', modifiers: 'modifiers', annotations: 'list:annotation', typeParameters: 'list:typeParameter', extends: 'node:type?', implements: 'list:type', body: 'node:block' }, '<annotations><modifiers>class <name><typeParameters><extends><implements> <body>', '通常クラス・継承・実装・内部クラス');
a('java_type_name_001', 'type', 'type', { name: 'def:qualified' }, '<name>', '単純型・完全修飾型・プリミティブ型');
a('java_type_generic_001', 'type', 'type', { base: 'node:type', arguments: 'list:type' }, '<base><<arguments>>', '型引数を持つ型');
a('java_type_diamond_001', 'type', 'type', { base: 'node:type' }, '<base><>', '生成式で型引数を推論するダイヤモンド。変数等の宣言型には使用しない');
a('java_type_array_001', 'type', 'type', { element: 'node:type' }, '<element>[]', '配列型。次元ごとに組み合わせる');
a('java_type_wildcard_001', 'type', 'type', { direction: 'choice:none|extends|super', bound: 'node:type?' }, '?<direction><bound>', 'ワイルドカードと上限・下限');
a('java_type_parameter_001', 'typeParameter', 'type', { name: 'def:identifier', bounds: 'list:type' }, '<name><bounds>', '型変数の名前と境界型');
a('java_type_union_001', 'type', 'type', { alternatives: 'list:type' }, '<alternatives>', '複数例外の型。catchで選択する');
a('java_parameter_001', 'parameter', 'method', { type: 'node:type', name: 'def:identifier', final: 'boolean', varargs: 'boolean', annotations: 'list:annotation' }, '<annotations><final><type><varargs> <name>', '型付き引数。可変長は末尾のみ');
a('java_method_001', 'member', 'method', { name: 'def:identifier', modifiers: 'modifiers', annotations: 'list:annotation', typeParameters: 'list:typeParameter', returns: 'node:type', parameters: 'list:parameter', throws: 'list:type', parameterLayout: 'choice:inline|multiline', body: 'node:block?' }, '<annotations><modifiers><typeParameters><returns> <name>(<parameters>)<throws> <body>', '通常メソッド。本文なしはabstract/nativeの契約を必要とする');
a('java_constructor_001', 'member', 'method', { name: 'def:identifier', modifiers: 'modifiers', annotations: 'list:annotation', parameters: 'list:parameter', throws: 'list:type', parameterLayout: 'choice:inline|multiline', body: 'node:block' }, '<annotations><modifiers><name>(<parameters>)<throws> <body>', 'コンストラクタ。所属クラス名と一致させる');
a('java_websocket_delegate_001', 'member', 'method', { event: 'choice:messageString|messageBinary|messagePong|error|open|close', sessionName: 'def:identifier', payloadName: 'def:identifier', receiver: 'node:expression' }, '<annotation>\npublic void <name>(Session <sessionName>, <payloadType> <payloadName>) {try{<receiver>.<delegate>(<sessionName>, <payloadName>);}catch (Exception e) {System.out.println("何かの例外が発生しました: " + e.getMessage());}}', 'WebSocketイベントの薄い委譲専用。引数順・委譲先・例外出力を固定し、他の業務処理を混在させない');
a('java_variable_001', 'declaration', 'method', { type: 'node:type', name: 'def:identifier', modifiers: 'modifiers', value: 'node:expression?' }, '<modifiers><type> <name><value>;', 'フィールド／局所変数／for・resource内の宣言');
a('java_annotation_001', 'annotation', 'method', { name: 'def:qualified', arguments: 'list:annotationValue' }, '@<name><arguments>', 'マーカー・単一値・名前付きアノテーション');
a('java_annotation_pair_001', 'annotationValue', 'method', { name: 'def:identifier', value: 'node:expression' }, '<name> = <value>', 'アノテーションの名前付き要素');
a('java_name_001', 'expression', 'expression', { name: 'def:identifier' }, '<name>', '値・依存の識別子参照');
a('java_this_001', 'expression', 'expression', {}, 'this', '自身のインスタンス');
a('java_super_001', 'expression', 'expression', {}, 'super', '基底クラスへの参照');
for (const [kind, template] of [['string', '<value>'], ['integer', '<value>'], ['long', '<value>L'], ['decimal', '<value>'], ['boolean', '<value>'], ['character', '<value>']]) a('java_literal_' + kind + '_001', 'expression', 'expression', { value: 'def:' + kind }, template, kind + 'リテラル。コード文字列として入力しない');
a('java_null_001', 'expression', 'expression', {}, 'null', 'nullリテラル');
a('java_member_001', 'expression', 'expression', { receiver: 'node:expression', name: 'def:identifier' }, '<receiver>.<name>', 'メンバー参照。呼出しとは分離する');
a('java_call_001', 'expression', 'expression', { callee: 'node:expression', arguments: 'list:expression', layout: 'choice:inline|multiline' }, '<callee>(<arguments>)', '通常呼出し。引数順と改行形式を固定する');
a('java_new_001', 'expression', 'expression', { type: 'node:type', arguments: 'list:expression', layout: 'choice:inline|multiline', anonymousBody: 'node:block?' }, 'new <type>(<arguments>)<anonymousBody>', '通常生成・匿名クラス');
a('java_array_access_001', 'expression', 'expression', { array: 'node:expression', index: 'node:expression' }, '<array>[<index>]', '配列要素参照');
a('java_array_new_001', 'expression', 'expression', { type: 'node:type', dimensions: 'list:expression' }, 'new <type><dimensions>', '次元式を持つ配列生成');
a('java_array_initializer_001', 'expression', 'expression', { type: 'node:type?', values: 'list:expression' }, '<type>{<values>}', '型付き配列生成・アノテーション内の配列初期化');
a('java_group_001', 'expression', 'expression', { value: 'node:expression' }, '(<value>)', '明示的な括弧');
a('java_cast_001', 'expression', 'expression', { type: 'node:type', value: 'node:expression' }, '(<type>)<value>', '型キャスト');
a('java_class_literal_001', 'expression', 'expression', { type: 'node:type' }, '<type>.class', 'Classオブジェクト参照');
a('java_binary_001', 'expression', 'expression', { left: 'node:expression', operator: 'binary', right: 'node:expression' }, '<left> <operator> <right>', '固定演算子の二項式。優先順位を保持する');
a('java_instanceof_001', 'expression', 'expression', { value: 'node:expression', type: 'node:type' }, '<value> instanceof <type>', '型の適合確認');
a('java_unary_001', 'expression', 'expression', { operator: 'unary', value: 'node:expression', postfix: 'boolean' }, '<operator><value>', '単項演算・前置後置更新');
a('java_assign_001', 'expression', 'expression', { target: 'node:expression', operator: 'assignment', value: 'node:expression' }, '<target> <operator> <value>', '代入・複合代入。左辺は代入可能な式に限定');
a('java_conditional_001', 'expression', 'expression', { condition: 'node:expression', yes: 'node:expression', no: 'node:expression' }, '<condition> ? <yes> : <no>', '条件演算子');
a('java_lambda_parameter_001', 'lambdaParameter', 'expression', { name: 'def:identifier' }, '<name>', '型推論するラムダ引数');
a('java_lambda_001', 'expression', 'expression', { parameters: 'list:lambdaParameter|parameter', body: 'node:expression|block' }, '(<parameters>) -> <body>', '式本体・ブロック本体のラムダ。通常関数と区別');
a('java_block_001', 'block', 'statement', { items: 'list:statement|member|class|declaration|comment|case', boundaries: 'blanks' }, '{\n<items>\n}', '順序・空行を持つブロック。親の用途で入力を制限');
a('java_statement_001', 'statement', 'statement', { expression: 'node:expression' }, '<expression>;', '呼出し・生成・代入・更新の式文');
a('java_return_001', 'statement', 'statement', { value: 'node:expression?' }, 'return<value>;', '戻り値返却または値なしの早期終了');
a('java_throw_001', 'statement', 'statement', { value: 'node:expression' }, 'throw <value>;', '例外送出');
a('java_break_001', 'statement', 'statement', {}, 'break;', 'ループまたはswitch終了');
a('java_continue_001', 'statement', 'statement', {}, 'continue;', 'ループの次の反復');
a('java_if_single_001', 'statement', 'statement', { condition: 'node:expression', then: 'node:statement' }, 'if(<condition>)<then>', '波括弧なしの単文if。入れ子ifは入力不可');
a('java_if_block_001', 'statement', 'statement', { condition: 'node:expression', then: 'node:block', else: 'node:block|statement?' }, 'if(<condition>)<then><else>', 'ブロックif・else・else if。継続節を同一行接続');
a('java_for_001', 'statement', 'statement', { initializer: 'node:declaration|expression', condition: 'node:expression', updates: 'list:expression', body: 'node:block' }, 'for(<initializer>; <condition>; <updates>)<body>', 'カウンタfor。本文はブロック');
a('java_for_each_001', 'statement', 'statement', { variable: 'node:parameter', iterable: 'node:expression', body: 'node:block' }, 'for(<variable> : <iterable>)<body>', '拡張for。走査対象の説明を付ける');
a('java_while_001', 'statement', 'statement', { condition: 'node:expression', body: 'node:block' }, 'while(<condition>)<body>', '条件ループ');
a('java_try_001', 'statement', 'statement', { resources: 'list:declaration', body: 'node:block', catches: 'list:catch', finally: 'node:block?' }, 'try<resources><body><catches><finally>', '通常try・resources・catch・finally');
a('java_catch_001', 'catch', 'statement', { parameter: 'node:parameter', body: 'node:block' }, 'catch(<parameter>)<body>', '例外型・変数・本文');
a('java_switch_001', 'statement', 'statement', { value: 'node:expression', cases: 'list:case' }, 'switch(<value>){\n<cases>\n}', '従来のコロン形式switch。式switchは未対応');
a('java_case_001', 'case', 'statement', { value: 'node:expression?', body: 'node:block' }, '<value>:\n<body>', 'caseまたはdefault。break等の作用を明記する');
a('java_synchronized_001', 'statement', 'statement', { lock: 'node:expression', body: 'node:block' }, 'synchronized(<lock>)<body>', '対象ロックを明示する同期ブロック');
a('java_comment_process_001', 'comment', 'comment', { meaning: 'def:meaning' }, '//<meaning>', '対象・処理分類から確定した処理説明');
a('java_comment_condition_001', 'comment', 'comment', { meaning: 'def:meaning' }, '//<meaning>の場合', '条件の肯否・対象と一致する意味を入力する');
a('java_comment_function_001', 'comment', 'comment', { meaning: 'def:meaning', style: 'choice:servlet|library|wide' }, '<divider>\n//\n//  <meaning>\n//\n<divider>', '関数・型の見出し。幅は67/77/80の固定選択');
a('java_comment_section_001', 'comment', 'comment', { meaning: 'def:meaning', style: 'choice:servlet|library|wide' }, '<divider>\n//  <meaning>\n<divider>', '処理段階の見出し');
a('java_comment_header_001', 'comment', 'comment', { date: 'def:date', summary: 'def:meaning', added: 'def:meaning', modified: 'def:meaning', deleted: 'def:meaning' }, '/**\n * 更新日時: <date>\n * 処理概要: <summary>\n * 前回バージョンとの違い:\n * - [ADD]: <added>\n * - [MOD]: <modified>\n * - [DEL]: <deleted>\n */', '更新ヘッダー。日付・概要・差分は設計で確定する');

const modifiers = ['public', 'protected', 'private', 'abstract', 'static', 'final', 'transient', 'volatile', 'synchronized', 'native', 'strictfp'];
const binary = ['||', '&&', '|', '^', '&', '==', '!=', '<', '<=', '>', '>=', '<<', '>>', '>>>', '+', '-', '*', '/', '%'];
for (const [id, count, purpose] of [['none', 0, '密接な文・コメント・制御構文内部'], ['unit', 1, '異なる処理単位・一般関数先頭'], ['section', 2, '処理見出しの前・関数の間'], ['major', 4, '大分類見出しの前']]) a('java_blank_' + id + '_001', 'blank', 'layout', {}, String(count), purpose);
const websocketProfiles = {
  messageString: ['@OnMessage', 'onMessage', 'String', 'onMessageByString'],
  messageBinary: ['@OnMessage', 'onMessage', 'ByteBuffer', 'onMessageByByteBuffer'],
  messagePong: ['@OnMessage', 'onMessage', 'PongMessage', 'onMessageByPongMessage'],
  error: ['@OnError', 'onError', 'Throwable', 'onError'],
  open: ['@OnOpen', 'onOpen', 'EndpointConfig', 'onOpen'],
  close: ['@OnClose', 'onClose', 'CloseReason', 'onClose']
};
function parameterLayout(structure, name, count) {
  if (structure === 'rest_servlet' && ['doGet', 'doPost'].includes(name)) return 'inline';
  if (structure === 'filter' && name === 'doFilter') return 'multiline';
  if (structure === 'websocket' && name === 'modifyHandshake') return 'inline';
  return count >= 2 ? 'multiline' : 'inline';
}
module.exports = { specs, modifiers, binary, websocketProfiles, parameterLayout, unary: ['!', '~', '+', '-', '++', '--'], assignment: ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>='] };
