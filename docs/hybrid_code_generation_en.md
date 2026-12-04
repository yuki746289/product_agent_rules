# The Limits of AI Development Harnesses: Hybrid Code Generation with 100% Reproducibility

[日本語版](hybrid_code_generation_ja.md) | [Original article on Qiita](https://qiita.com/qiiChan/items/ee342ed5d49f8e63cb15)

## 1. The pitfalls of AI harnesses

As you develop software with AI, you start wanting more fine-grained control over the AI.

Coding conventions and verification rules keep piling up, and before you know it, you find yourself in a situation where:

**Implementing just a few hundred lines of code takes half a day.**

You started using AI to speed up development, yet the rules themselves are slowing it down.

That defeats the whole purpose of using AI.

## 2. The limits of harnesses

When I thought about why this happens, I came to the following conclusion:

**There is a limit to what we can control through text instructions alone.**

Up to around the high-level design stage, I think text instructions work reasonably well.

Implementation, however, is largely a digital task. Trying to control it through analog-like text instructions does not guarantee reproducibility.

It reminds me of trying to express a mathematical formula entirely in natural language.

For example:

$$
x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}
$$

With mathematical notation, that is all we need.

Imagine expressing the whole formula in words, then checking whether the explanation is correct, also using words. That would be quite tedious, wouldn't it?

Isn't that similar to what we do when we define detailed implementation rules in text and ask AI to implement and verify them?

A harness can also include tools and validation mechanisms. Here, I am focusing on text-based control. I use "analog processing" as shorthand for AI interpretation and judgment, and "digital processing" for deterministic program execution.

## 3. Solutions

So what can we do?

I think there are two broad approaches.

### 1. Fully digital

The first approach is to control implementation strictly through code.

In other words, write implementation code that implements code.

Instead of defining rules in text, define them in code. Turning everything into explicit logic, however, is quite a bit of work.

### 2. A hybrid of digital processing and text

The second approach is to combine digital processing with text-based instructions.

Put simply:

> Prepare reusable code pieces in advance, then assemble them like puzzle pieces or building blocks.

Functions, variable declarations, if statements, for loops and comments can all be prepared as pieces.

The AI's job is to work out which pieces to use and how to combine them to meet the requirements.

Once the combination is settled, the rest is digital processing.

Preparing the code pieces takes time upfront. But conversion itself is fast, and with the same combination of pieces and conversion conditions, **code generation is 100% reproducible.**

The pieces can also be customized to match your own coding conventions.

```mermaid
flowchart LR
    subgraph T["Traditional approach"]
        direction TB
        T1("Requirements and rules") --> T2("AI: detailed design")
        T2 --> T3("AI: code creation")
        T3 --> T4("Source code")
        T4 --> T5("AI: code review")
        T5 -->|Issues found| T6("AI: code fixes")
        T6 --> T4
        T5 -->|No issues| T7("Implementation complete")
    end

    subgraph H["Hybrid approach"]
        direction TB
        H1("Requirements and rules") --> H2("AI: detailed design and piece assembly")
        H2 --> H3("Piece Code File")
        H3 --> H4("Automatic code generation")
        H4 --> H5("Source code")
        H5 --> H6("Machine validation")
        H6 -->|Pass| H7("Implementation complete")
    end

    T ~~~ H

    classDef ai fill:#30343b,stroke:#5481b5,color:#ffffff;
    classDef digital fill:#303a34,stroke:#519368,color:#ffffff;
    classDef normal fill:#333333,stroke:#999999,color:#ffffff;
    classDef issue fill:#3d3030,stroke:#c76b6b,color:#ffffff;

    class T2,T3,H2 ai;
    class T5,T6 issue;
    class H4,H6 digital;
    class T1,T4,T7,H1,H3,H5,H7 normal;

    style T fill:#292929,stroke:#555555,color:#ffffff;
    style H fill:#292929,stroke:#555555,color:#ffffff;
```

This article focuses on that hybrid approach.

---

## 4. What is a code piece?

Let's take JavaScript if statements as an example.

There are several ways of writing an if statement, aren't there?

**Pattern 1: Single statement without braces (`js_if_007`)**

```javascript
if(condition)value = 0;
```

**Pattern 2: Multiline block (`js_if_009`)**

```javascript
if(condition){
  value = 0;
  count++;
}
```

**Pattern 3: AND conditions (`js_if_006`)**

```javascript
if(type == 1 &&
   mode == 2){
  value = 0;
}
```

**Pattern 4: Combined branches (`js_if_009`, `js_if_010`, `js_if_011`)**

```javascript
if(conditionA){
  value = 1;
}else if(conditionB){
  value = 2;
}else{
  value = 3;
}
```

These are illustrative examples. The actual references define applicability and selection priorities.

We register these code patterns as pieces beforehand and assign each piece an ID.

Here is how the actual JavaScript reference manages if statements:

| Piece ID | Purpose |
| --- | --- |
| `js_if_001` | Simple assignment |
| `js_if_002` | Assignment of a function result |
| `js_if_003` | Three aligned single-line branches |
| `js_if_004` | Multiline branches |
| `js_if_005` | Early return |
| `js_if_006` | If with AND conditions |
| `js_if_007` | Single statement without braces |
| `js_if_008` | Single-line block |
| `js_if_009` | Multiline block |
| `js_if_010` | Else-if clause |
| `js_if_011` | Else clause |
| `js_if_012` | Branch sequence with parent and branch headings |

[Actual if-statement reference](../.rules_v18/dev/reference/js/1.0/code/ref_js_code_if.md)

Of course, this is not limited to if statements. Functions, variable declarations, loops, operators, comments and blank lines can all be represented in the same way.

Which patterns to register is up to your coding conventions and preferences.

```mermaid
flowchart TD
    A("If statement<br/>js_if_007")
    B("Binary expression<br/>js_expr_binary_001")
    C("Addition assignment<br/>js_assign_add_001")
    D("Identifier reference<br/>js_expr_identifier_001")
    A --> E("Assemble pieces")
    B --> E
    C --> E
    D --> E
    E --> F("if(amount > 0)amountTotal += amount;")
    style A fill:#30343b,stroke:#5481b5,color:#ffffff
    style B fill:#303a34,stroke:#519368,color:#ffffff
    style C fill:#3a352d,stroke:#bf9348,color:#ffffff
    style D fill:#37313e,stroke:#9475b8,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

**Rather than asking AI to decide how to write code every time, decide how it should be written in advance.**

---

## 5. How do we implement code from pieces?

We use two kinds of files:

- **Piece Reference File:** definitions of the available pieces.
- **Piece Code File:** the selected pieces and how they are connected.

A conversion program uses these inputs to create source code.

### 5.1 Piece Reference File

Suppose we want to implement this line:

```javascript
if(amount > 0)amountTotal += amount;
```

The if-statement piece is `js_if_007`. Its reference defines the following form:

```text
if(<conditionPiece>)<statementPiece>
```

The information required is a condition and a statement.

| Input | Expanded content |
| --- | --- |
| conditionPiece | `amount > 0` |
| statementPiece | `amountTotal += amount;` |

The condition and statement are themselves assembled from smaller pieces, rather than supplied as arbitrary code strings.

Think of building blocks containing smaller building blocks.

### 5.2 Piece Code File

So which pieces do we use? That information is stored in the Piece Code File.

Here is an excerpt from the actual sample:

```json
{
  "id": "SIf",
  "ref": "js_if_007",
  "version": "draft-3",
  "slots": {
    "conditionPiece": "EPositive",
    "statementPiece": "SAdd"
  }
}
```

| Field | Meaning |
| --- | --- |
| `id` | ID of this piece occurrence |
| `ref` | Reference definition ID |
| `version` | Reference version |
| `slots` | Child piece or definition references needed for assembly |

Here, the condition is `EPositive` and the statement is `SAdd`.

The condition itself is defined as follows:

```json
{
  "id": "EPositive",
  "ref": "js_expr_binary_001",
  "version": "draft-3",
  "slots": {
    "leftPiece": "EAmount",
    "operatorPiece": "OGreater",
    "rightPiece": "EZero"
  }
}
```

This expands to `amount > 0`.

The pieces are connected through IDs.

### 5.3 Converting pieces to code

```mermaid
flowchart TD
    A("SIf: If statement") -->|Condition| B("EPositive: Binary expression")
    A -->|Statement| C("SAdd: Expression statement")
    B --> D("EAmount: amount")
    B --> E("OGreater: Greater-than operator")
    B --> F("EZero: 0")
    C --> G("EAdd: Addition assignment")
    C --> H("End: Semicolon")
    G --> I("ETotal: amountTotal")
    G --> D
    style A fill:#30343b,stroke:#5481b5,color:#ffffff
    style B fill:#3a352d,stroke:#bf9348,color:#ffffff
    style C fill:#303a34,stroke:#519368,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

Once the combination has been defined, a program simply expands it:

```javascript
if(amount > 0)amountTotal += amount;
```

No AI judgment is involved in this conversion.

Unregistered or unsupported pieces are treated as errors. AI is not allowed to fill in missing code on its own; missing definitions or converter capabilities must be added separately.

### 5.4 Detailed design and implementation

When do we create the Piece Code File?

Under these development rules, the information necessary for implementation is determined during detailed design:

- Piece IDs
- Function and variable names
- Conditions and operators
- Execution order
- Comment content
- Blank-line placement

When changing existing code, AI decides how to represent the new requirements with pieces and fit them into the existing Piece Code File. There is no need to recreate unchanged parts.

**This is the analog part of the process.**

Updating the pieces and converting them to source code are digital operations performed by programs.

```mermaid
flowchart TD
    A("New or changed requirements") --> B
    R("Piece references") --> B
    E("Existing piece code") --> B
    subgraph Analog[Analog processing: AI]
        B("Detailed design") --> C("Select pieces and define updates")
    end
    C --> D
    E --> D
    subgraph Digital[Digital processing: program]
        D("Create or update piece code") --> F("Convert to source code")
        R --> F
        F --> G("Machine validation")
    end
    G --> H("Required behavior tests")
    classDef analog fill:#30343b,stroke:#5481b5,color:#ffffff
    classDef digital fill:#303a34,stroke:#519368,color:#ffffff
    class B,C analog
    class D,F,G digital

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
    style Analog fill:#292929,stroke:#555555,color:#ffffff;
    style Digital fill:#292929,stroke:#555555,color:#ffffff;
```

Since detailed design has already determined the information needed for implementation, AI does not need to decide how to write the code again during implementation.

---

## 6. Sample code

Let's look at an actual function represented entirely as pieces.

This example adds up only the positive amounts in an array.

```text
Input:  [100, -50, 200, 0, 300]
Output: 600
```

The sample is included in [development rules v18](../.rules_v18/dev/examples/pieces-js/).

### 6.1 Piece Reference Files

Piece Reference Files are stored in Markdown (.md), organized by function, condition, loop, comment and other categories.

| File | Content |
| --- | --- |
| `ref_js_code_function.md` | Functions |
| `ref_js_code_if.md` | Conditional branches |
| `ref_js_code_loop.md` | Loops |
| `ref_js_code_assign.md` | Assignments |
| `ref_js_code_expression.md` | Expressions and operators |
| `ref_js_comment.md` | Comments |
| `ref_js_naming.md` | Naming conventions |
| `ref_js_layout_blank_lines.md` | Blank lines |
| `ref_js_layout_alignment.md` | Alignment |

The JavaScript reference set 1.7 contains 259 IDs across 45 files, including its dependencies. This does not mean every ID is supported by the converter.

[JavaScript piece references](../.rules_v18/dev/reference/js/)

### 6.2 Piece Code File

Piece Code Files are saved in JSON. The sample uses:

```text
selectPositiveAmountTotal.js.pieces.json
```

The file manages the following information:

| Field | Content |
| --- | --- |
| `target` | Output path, encoding and line endings |
| `references` | Selected references, versions and SHA-256 |
| `graph.defs` | Function names, variable names, values and other definitions |
| `graph.pieces` | Piece occurrences and connections |
| `graph.roots` | File-level structure |
| `comments` | Comment placement |
| `spacing` | Blank-line placement |
| `documentation` | Function descriptions, parameters and return values |

For example, the function's overall structure is defined like this:

```json
{
  "id": "Function",
  "ref": "js_function_001",
  "version": "draft-3",
  "slots": {
    "parameterPieceList": [
      "Parameter"
    ],
    "statementPieceList": [
      "SInit",
      "SFor",
      "SReturn"
    ]
  }
}
```

The function consists of initialization, amount aggregation and returning the result.

```mermaid
flowchart TD
    A("Function: Sum positive amounts") --> P("Parameter: Amount array")
    A --> B("SInit: Initialization")
    A --> C("SFor: Aggregation")
    A --> D("SReturn: Return result")
    C --> E("SAmount: Get amount")
    C --> F("SIf: Positive check")
    F --> G("EPositive: Condition")
    F --> H("SAdd: Addition")
    style A fill:#30343b,stroke:#5481b5,color:#ffffff
    style C fill:#303a34,stroke:#519368,color:#ffffff
    style F fill:#3a352d,stroke:#bf9348,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

The if statement from section 5 is one of the pieces making up this function.

Even its comment is managed as a piece:

```json
{
  "id": "CPositive",
  "ref": "js_comment_condition_001",
  "version": "draft-1",
  "slots": {
    "conditionMeaningRef": "DPositiveMeaning"
  }
}
```

The value of `DPositiveMeaning` is "金額が正数" (the amount is positive). The reference and ownership information determine the comment placed before the if statement.

The complete JSON is available here: [selectPositiveAmountTotal.js.pieces.json](../.rules_v18/dev/examples/pieces-js/selectPositiveAmountTotal.js.pieces.json).

The JSON snippets in this article are actual excerpts, not standalone executable models.

### 6.3 Source code file

The converter uses the Piece Reference Files and Piece Code File to create JavaScript.

Below is the registered sample with piece-ID annotations omitted for readability. The original Japanese comments are retained so the excerpt matches the repository.

```javascript
/////////////////////////////////////////////////////////////////////
//
//  正数金額合計取得
//
/////////////////////////////////////////////////////////////////////
let selectPositiveAmountTotal = function(
    listAmount
){


  /////////////////////////////////////////////////////////////////////
  //  初期化
  /////////////////////////////////////////////////////////////////////

  //合計金額初期化
  let amountTotal = 0;


  /////////////////////////////////////////////////////////////////////
  //  金額集計
  /////////////////////////////////////////////////////////////////////

  //金額一覧を先頭から順に処理
  for(let i = 0; i < listAmount.length; i++){
    //金額取得
    let amount = listAmount[i];
    //金額が正数の場合
    if(amount > 0)amountTotal += amount;
  }


  /////////////////////////////////////////////////////////////////////
  //  結果返却
  /////////////////////////////////////////////////////////////////////

  //合計金額返却
  return amountTotal;
};
```

The section comments mean initialization, amount aggregation, and returning the result.

As you can see, the program generates not only the logic, but also comments and blank lines. These are managed in the Piece Code File, so AI does not need to decide their formatting or placement again at implementation time.

[Full JavaScript with annotations](../.rules_v18/dev/examples/pieces-js/selectPositiveAmountTotal.js)

### 6.4 File formats

| File | Format | Purpose |
| --- | --- | --- |
| Piece Reference File | MD | Piece definitions |
| Piece Code File | JSON (`.js.pieces.json`) | Implementation information |
| Piece Code Reference File | MD (`.js.pieces.md`) | Human-readable documentation |
| Source code file | JS | Generated source |

```mermaid
flowchart TD
    A("Piece Reference Files (MD)") --> C
    B("Piece Code File (JSON)") --> C
    C("Code converter") --> D("Source code (JS)")
    C --> E("Piece Code Reference File (MD)")
    style B fill:#30343b,stroke:#5481b5,color:#ffffff
    style C fill:#303a34,stroke:#519368,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

The JSON Piece Code File is the single source of truth for implementation. The source code and reference Markdown are generated from it.

To change the code, modify the Piece Code File rather than editing JavaScript directly. If conversion itself is incorrect, fix the reference or converter and regenerate.

### 6.5 Code converter

The converter is included in the development rules repository.

After installing v18 as `.rules` in a target project, run from the project root:

```bash
node .rules/dev/tools/js-pieces/js-pieces.cjs generate \
  --root . \
  --model .rules/dev/examples/pieces-js/selectPositiveAmountTotal.js.pieces.json \
  --out-dir generated-sample
```

The runtime is Node.js 24. Choose a new output directory so existing artifacts are not overwritten.

With identical Piece Reference Files, Piece Code File, converter, output settings and required execution conditions, running the conversion repeatedly produces the same source code.

**Code generation is 100% reproducible.**

Of course, whether AI chose the right combination of pieces and whether the product behaves as specified still need to be verified separately.

v18 also provides mechanisms for generating function lists, change lists, verification tables and final summaries. The original JavaScript distribution recorded 44 passing portable tests, with zero failures or skips. Those tests concern the converter and distribution, not a guarantee of product behavior.

- [Development rules v18](../.rules_v18/)
- [Piece Code File format](../.rules_v18/dev/tools/js-pieces/PIECE_FORMAT.md)
- [JavaScript converter](../.rules_v18/dev/tools/js-pieces/)
- [v18 change and verification records](../修正_v18.md)

Repository update: v18 now also includes Java tooling. This article retains the JavaScript example used in the original publication; see the [Java converter](../.rules_v18/dev/tools/java-pieces/README.md) for the supported Java scope.

---

## 7. Summary

I built a way to implement code using a hybrid of digital processing and text.

In my development environment, Piece Code Files have been created for all existing JavaScript files.

Preparing references and converters takes some upfront effort. Once they exist, however, they can be reused across development projects.

Detailed design also takes time, because the pieces and their combinations must be decided at that stage.

Even so, I see two major benefits:

- **Implementation and code verification can become dramatically faster than managing everything through text instructions.**
- **100% code generation reproducibility can be guaranteed when the Piece Code File, references, converter, output settings and execution conditions are identical.**

If the same pieces produce the same source code, why ask AI to repeat checks that the converter can already guarantee?

Even if we spend more time on detailed design, we can significantly reduce the time spent on subsequent implementation and verification.

I intend to evaluate the precise end-to-end time savings, including detailed design and piece updates.

Defining more detailed rules for AI is one possible approach.

But perhaps we should also ask whether we are assigning AI tasks that do not need AI in the first place.

**Let AI handle what it does well, and let programs handle what can be processed deterministically.**

This time, I applied the hybrid approach to code implementation. I think the same idea could be applied to other development stages as well.

---

### Related technologies and references

Generating code from structured data is not a new concept; DSLs and model-driven development have existed for years. I see this work as an application of those ideas to rule compliance and reducing verification overhead in AI-driven development.

- [Leveraging LLMs for Multi-File DSL Code Generation: An Industrial Case Study](https://arxiv.org/abs/2604.24678)
- [GitHub Spec Kit](https://github.github.com/spec-kit/)
