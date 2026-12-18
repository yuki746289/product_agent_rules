'use strict';

// Registered graph expansion; no source-code or Markdown fallback input.
function renderGraph(g, registry, layout, blank, annotate = false, fileAnnotation = '', commentTrace = null, positions = null) {
    let pm = new Map(g.pieces.map(x => [x.id, x])), dm = new Map(g.defs.map(x => [x.id, x])), propertyWidths = new Map();
    const sourceLayout = (g.composition?.rules || []).find(rule => rule.ref === 'js_layout_source_001');
    const sourceIndents = new Map((sourceLayout?.roles.entityIndents || []).map(item => [item.id, item.indent]));
    const sourceEnds = new Map((g.composition?.rules || []).filter(rule => rule.ref === 'js_layout_source_end_001').map(rule => [rule.ids[0], rule.roles.endPiece]));
    for (let owner of g.pieces)
        if (owner.slots.propertyPieceList) {
            let props = owner.slots.propertyPieceList.map(id => pm.get(id)).filter(p => p.ref === "js_expr_property_001"), width = Math.max(0, ...props.map(p => data(p.slots.keyDefinitionOrStringRef).length));
            for (let p of props)
                propertyWidths.set(p.id, width);
        }
    let alignment = g.alignment || { groups: [], assignment: {}, call: {}, argument: {}, subscript: {} }, blocked = new Set(), childMemo = new Map();

    const memberWidths=new Map();for(const group of alignment.groups)if(group.ref==='js_align_member_001')for(const id of group.ids)memberWidths.set(id,group.width);
    function isAndExpression(id) {
        const piece = pm.get(id);
        return !!piece && (/^js_condition_and_/.test(piece.ref) || piece.ref === 'js_expr_group_001' && isAndExpression(piece.slots.expressionPiece) || piece.ref === 'js_expr_binary_001' && pm.get(piece.slots.operatorPiece)?.ref === 'js_op_or_001' && [piece.slots.leftPiece, piece.slots.rightPiece].some(isAndExpression));
    }
    for (let p of g.pieces)
        if (["js_if_007", "js_if_010", "js_if_011", "js_loop_for_001", "js_function_005"].includes(p.ref)) {
            for (let k of ["statementPiece", "branchPiece"])
                if (p.slots[k] && pm.get(p.slots[k])?.ref !== "js_block_001")
                    blocked.add(p.slots[k]);
        }
    const pathArrays = require('./path-array.cjs').createPathArrayLayout(g, pm, dm, layout);
    function children(id, seen = new Set()) { if (childMemo.has(id))
        return childMemo.get(id); if (seen.has(id))
        return []; seen.add(id); let p = pm.get(id), out = [], unique = new Set(); function add(v) { if (Array.isArray(v)) {
        v.forEach(add);
        return;
    } if (!pm.has(v))
        return; let c = pm.get(v), tag = c.ref + "@" + c.version; if (!unique.has(tag)) {
        unique.add(tag);
        out.push(tag);
    } for (let x of children(v, seen))
        if (!unique.has(x)) {
            unique.add(x);
            out.push(x);
        } } Object.values(p.slots).forEach(add); add(p.continuation); add(layout.leading[id] || []); add(layout.inline[id] || []); for (let [k, a] of Object.entries(layout.tails))
        if (k.startsWith(id + ":"))
            add(a); for (let [k, plan] of Object.entries(blank.plans))
        if (k.startsWith(id + ":"))
            for (let b of plan.boundaries) {
                let tag = b.ref + "@" + registry.get(b.ref).version;
                if (!unique.has(tag)) {
                    unique.add(tag);
                    out.push(tag);
                }
            } for (let a of alignment.groups)
        if (a.owner === id || a.ids.includes(id)) {
            let tag = a.ref + "@" + registry.get(a.ref).version;
            if (!unique.has(tag)) {
                unique.add(tag);
                out.push(tag);
            }
        } for (let rule of g.composition?.rules || [])
        if (rule.ids.includes(id) && !(p.ref === "js_if_008" && rule.ref === p.ref && rule.version === p.version)) {
            let tag = rule.ref + '@' + rule.version;
            if (!unique.has(tag)) {
                unique.add(tag);
                out.push(tag);
            }
        } childMemo.set(id, out); return out; }
    function annotation(id) { let p = pm.get(id), rows = []; for (let rule of g.composition?.rules || [])
        if (rule.ids.includes(id) && !(p.ref === "js_if_008" && rule.ref === p.ref && rule.version === p.version))
            rows.push("// @piece " + rule.ref + "@" + rule.version + " use=" + id); for (let macro of g.composition?.decompositions || [])
        if (macro.roots.includes(id)) {
            let m = pm.get(macro.id);
            rows.push("// @piece " + m.ref + "@" + m.version + " use=" + m.id);
        } let tags = children(id); rows.push("// @piece " + p.ref + "@" + p.version + " use=" + id + (tags.length ? " children=" + tags.join(",") : "")); return rows.join("\n") + "\n"; }
    const branchHeadingIds = new Set((g.branchConnections || []).flatMap(c => c.comments));
    const ind = s => s.split("\n").map(x => x.startsWith("\u0001") ? x.slice(1) : x ? "  " + x : x).join("\n");
    function data(id, key = "") {
        let d = dm.get(id);
        if (!d)
            throw Error("missing data " + id);
        if (/Description|Meaning/.test(key) && d.description)
            return d.description;
        if (d.role === "comment-style") {
            let s = d.value;
            if (s.kind === "block-open")
                return "/" + "*".repeat(s.value === "wide" ? 78 : 68);
            if (s.kind === "block-close")
                return "*".repeat(s.value === "wide" ? 79 : 68) + "/";
            return "//" + " ".repeat(s.value);
        }
        if (d.role === "design-ids")
            return d.value.join("");
        if (d.role === "literal")
            return JSON.stringify(d.value).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
        if (d.role === "hex-mask")
            return d.value.value.toString(16).padStart(d.value.bits / 4, "0");
        return String(d.value);
    }
    let commentCodeDepth = 0;
    function commentCode(id) {
        commentCodeDepth++;
        try {
            return r(id, false);
        }
        finally {
            commentCodeDepth--;
        }
    }
    function ctext(id) {
        let p = pm.get(id), q = p.slots;
        if (p.ref === 'js_comment_source_header_001')
            return ['/**', ...q.rowPieceList.map(id => r(id, true)), ' */'].join('\n');
        if (p.ref === 'js_comment_source_history_001') {
            const meaning = data(q.meaningRef);
            return ' * ' + data(q.dateRef) + 'までの履歴:' + (meaning ? ' ' + meaning : '');
        }
        if (p.ref === 'js_comment_source_change_001')
            return ' * - [' + q.category + ']: ' + data(q.meaningRef);
        if (p.ref === 'js_comment_source_dated_change_001')
            return ' * - ' + data(q.dateRef) + ' [' + q.category + ']: ' + data(q.meaningRef);
        if (p.ref === 'js_comment_source_service_001')
            return ' * ' + q.service + '追加: ' + data(q.meaningRef);
        if (p.ref === 'js_comment_function_002') {
            const rows = q.supplementContentPieceList.map(id => '//' + ' '.repeat(4) + r(id, true).trimStart());
            return ['/'.repeat(69), '//', '//  ' + data(q.functionDescriptionRef, 'functionDescriptionRef'), '//', ...rows, '//', '/'.repeat(69)].join('\n');
        }
        if (p.ref === 'js_comment_parameter_001') {
            let name = data(q.parameterDefinitionRef), meaning = data(q.parameterMeaningRef, 'parameterMeaningRef');
            let wrapper = [...pm.values()].find(x => x.ref === 'js_comment_content_001' && x.slots.registeredCommentContentPiece === id);
            let heading = wrapper && [...pm.values()].find(x => x.ref === 'js_comment_function_002' && x.slots.supplementContentPieceList.includes(wrapper.id));
            let owner = Object.entries(layout.leading).find(([owner, ids]) => ids.includes(id));
            let peers = heading ? heading.slots.supplementContentPieceList.map(x => pm.get(pm.get(x).slots.registeredCommentContentPiece)).filter(x => x.ref === 'js_comment_parameter_001') : owner ? owner[1].map(x => pm.get(x)).filter(x => x.ref === 'js_comment_parameter_001') : [p];
            let width = Math.max(...peers.map(x => data(x.slots.parameterDefinitionRef).length));
            return data(q.parameterPrefixStyleRef) + name.padEnd(width) + ' : ' + meaning;
        }

        if(p.ref==='js_comment_divider_004'){
            const label=data(q.dividerLabelRef);
            if(!['クラス','変数'].includes(label))throw Error('unregistered divider label');
            return '//'+label+'-'.repeat(label==='クラス'?72:74);
        }
        if(p.ref==='js_comment_continuation_001'){
            const previous=pm.get(q.previousItemPiece);
            if(previous?.ref!=='js_comment_field_001')throw Error('continuation requires its field item');
            const style=dm.get(previous.slots.fieldPrefixStyleRef)?.value?.value;
            const label=data(previous.slots.fieldLabelRef),width=[...label].reduce((sum,c)=>sum+(c.charCodeAt(0)<128?1:2),0);
            return '//'+' '.repeat(style+width+3)+data(q.continuationMeaningRef);
        }

        if (p.ref === 'js_comment_content_001')
            return r(q.registeredCommentContentPiece, true).replace(/^\/\/\s?/, '');
        if (p.ref === "js_comment_index_001") {
            let name = data(q.functionDescriptionRef, "functionDescriptionRef"), sig = r(q.functionSignaturePiece, true);
            return "//      " + name + "\n" + sig.split("\n").map(s => "//      " + s).join("\n");
        }
        if (p.ref === "js_comment_signature_001") {
            const nested=[...pm.values()].some(parent=>parent.ref==="js_comment_index_001"&&parent.slots.functionSignaturePiece===id);
            return (nested?"":"//      ")+data(q.functionDefinitionRef)+"("+q.parameterPieceList.map(x=>r(x,true)).join(", ")+");";
        }
        if (p.ref === "js_comment_signature_let_001") {
            const nested=[...pm.values()].some(parent=>parent.ref==="js_comment_index_001"&&parent.slots.functionSignaturePiece===id);
            const list=(g.composition?.rules||[]).find(rule=>/^js_list_00[123]$/.test(rule.ref)&&rule.ids[0]===id&&rule.roles?.slot==='parameterPieceList');
            const params=q.parameterPieceList.map(x=>r(x,true));
            if (!nested && list?.roles.layout === 'leading-comma' && params.length > 1)
                return "//      let " + data(q.functionDefinitionRef) + "(\n" + params.map((x, i) => i ? "//        , " + x : "//          " + x).join("\n") + ");";
            return (nested?"":"//      let ")+data(q.functionDefinitionRef)+"("+params.join(", ")+");";
        }
        if (p.ref === "js_comment_disabled_001" || p.ref === "js_comment_code_example_001") {
            let code = commentCode(q.registeredCodePiece).trimEnd(), prefix = p.ref === "js_comment_disabled_001" ? data(q.disabledPrefixStyleRef) : "//  ";
            return code.split("\n").map(s => prefix + s).join("\n");
        }
        if (p.ref === "js_comment_id_001") {
            let s = r(q.commentContentPiece, true).replace(/^\/\/\s?/, "");
            return "// " + data(q.designIdRefList) + " " + s;
        }
        if (p.ref === "js_comment_major_003") {
            const headings = q.sectionMeaningRefList.map(x => "*  " + data(x)).join("\n");
            const content = q.blockContentPieceList.map(x => r(x, true)).join("\n").split("\n").filter(Boolean).map(x => "* " + x.replace(/^\/\/\s?/, "")).join("\n");
            if (content.includes('*/') || q.sectionMeaningRefList.some(x => data(x).includes('*/'))) throw Error('block comment input contains a closing delimiter: ' + id);
            return data(q.blockOpenStyleRef) + "\n*\n*\n" + headings + "\n*\n" + (content ? content + "\n" : "") + "*\n" + data(q.blockCloseStyleRef);
        }
        if (p.ref === "js_comment_major_001") {
            let content = q.blockContentPieceList.map(x => r(x, true)).join("\n").split("\n").filter(Boolean).map(x => "* " + x.replace(/^\/\/\s?/, "")).join("\n");
            if (content.includes('*/') || data(q.sectionMeaningRef).includes('*/')) throw Error('block comment input contains a closing delimiter: ' + id);
            return data(q.blockOpenStyleRef) + "\n*\n*\n*  " + data(q.sectionMeaningRef) + "\n*\n" + (content ? content + "\n" : "") + "*\n" + data(q.blockCloseStyleRef);
        }
        if (p.ref === "js_comment_block_001") {
            const plain = new Set(q.plainPieceList || []);
            const lines = q.contentPieceList.map(itemId => {
                const item = pm.get(itemId);
                if (item.ref === "js_comment_empty_001") return "";
                if (plain.has(itemId)) return item.ref === "js_comment_disabled_001" || item.ref === "js_comment_code_example_001"
                    ? commentCode(item.slots.registeredCodePiece).trimEnd() : ctext(itemId).replace(/^\/\//, "");
                return ctext(itemId);
            });
            return "/*\n" + lines.join("\n") + "\n*/";
        }
        return registry.get(p.ref).template.replace(/<([\w]+)>/g, (a, k) => { let v = q[k]; if (v === undefined)
            throw Error(p.ref + " missing " + k); return Array.isArray(v) ? v.map(x => pm.has(x) ? r(x, true) : data(x, k)).join("\n") : pm.has(v) ? r(v, true) : data(v, k); });
    }

    const compactRules = new Map((g.composition?.rules || []).filter(rule =>
        rule.ref === 'js_if_003' && rule.version === 'draft-2' && Array.isArray(rule.roles?.branches))
        .map(rule => [rule.ids[0], rule]));
    function compactChain(rule) {
        const prefixIds = rule.roles.prefixComments || [];
        const rendered = rule.roles.branches.map((id, index) => {
            const branch = pm.get(id), block = pm.get(branch.slots.branchPiece);
            const ids = branch.slots.statementPieceList || block?.slots.statementPieceList ||
                (branch.slots.statementPiece ? [branch.slots.statementPiece] : [branch.slots.branchPiece]);
            if (ids.length !== 1) throw Error('compact branch requires one statement');
            const statement = pm.get(ids[0]);
            const code = r(statement.id, true).trimEnd();
            let condition = branch.ref === 'js_if_011' ? null : r(branch.slots.conditionPiece, true);
            const conditionPiece = branch.ref === 'js_if_011' ? null : pm.get(branch.slots.conditionPiece);
            if (condition && /[\r\n]/.test(condition) && /^js_condition_and_/.test(conditionPiece?.ref || '')) {
                const condIds = conditionPiece.slots.conditionPieceList || conditionPiece.slots.comparisonPieceList;
                condition = condIds.map(x => r(x, true)).join(' && ');
            }
            if (/[\r\n]/.test(code + (condition || ''))) throw Error('compact branch child must be single-line');
            const connection = (g.branchConnections || []).find(c => c.next === id);
            const before = index ? [...(connection?.comments || []), ...(layout.leading[id] || [])] : [];
            const plan = blank.plans[(block?.id || id) + ':statementPieceList'];
            const after = [...(plan?.entities.filter(e => e.comment).map(e => e.id) || []),
                ...(layout.inline[statement.id] || []), ...(layout.inline[block?.id] || []), ...(layout.inline[id] || [])];
            return { condition, code, before: [...new Set(before)].filter(id => !prefixIds.includes(id)), after: [...new Set(after)] };
        });
        const width = Math.max(...rendered.map(row => row.condition?.length || 0));
        const bodyWidth = Math.max(...rendered.map(row => row.code.length));
        const prefix = prefixIds.filter(id => !(layout.leading[rule.ids[0]] || []).includes(id)).map(id => r(id,true).replace(/\u0001/g,'')).join('\n');
        return (prefix ? prefix + '\n' : '') + rendered.map((row,index) => {
            const prefix = row.before.map(id => r(id,true).replace(/\u0001/g,'')).join('\n');
            const condition = row.condition === null ? 'else'.padEnd(7) + ' '.repeat(width + 2)
                : (index ? 'else if' : '     if') + '(' + row.condition.padEnd(width) + ')';
            const notes = row.after.map(id => r(id,true).replace(/\u0001/g,''));
            const line = condition + '{' + row.code.padEnd(bodyWidth) + '}' +
                (notes.length ? '  ' + notes[0] : '');
            return (prefix ? prefix + '\n' : '') + line + (notes.length > 1 ? '\n' + notes.slice(1).join('\n') : '');
        }).join('\n');
    }


function commaBeforeOwnedInline(code,id){
  const seen=new Set(),stack=[id];
  while(stack.length){const at=stack.pop();if(seen.has(at))continue;seen.add(at);const piece=pm.get(at);if(!piece)continue;
    const comments=layout.inline[at]||[];
    if(comments.length){const suffix='  //'+comments.map(x=>r(x,true).replace(/^\/\/\s?/, '')).join(' / ');if(code.endsWith(suffix))return code.slice(0,-suffix.length)+','+suffix;}
    for(const value of Object.values(piece.slots).flat())if(pm.has(value))stack.push(value);
  }
  return code+',';
}

    function r(id, suppress = false, skipLeading = false, skipAnnotation = false) {
        let p = pm.get(id);
        if (!p)
            throw Error("missing " + id);
        let q = p.slots, result;
        if (compactRules.has(id))
            result = compactChain(compactRules.get(id));
        else if ((p.ref === "js_return_001" || p.ref === "js_return_002") && sourceEnds.has(id))
            result = "return" + (p.ref === "js_return_001" ? " " + r(q.expressionPiece, suppress) : "") + r(sourceEnds.get(id), suppress);
        else if (sourceEnds.has(id))
            result = r(q.expressionPiece, suppress) + r(sourceEnds.get(id), suppress);
        else if (p.ref.startsWith("js_comment_"))
            result = ctext(id);
        else if(p.ref==="js_expr_string_single_001"){
            const value=dm.get(q.stringDataRef)?.value;
            if(typeof value!=="string")throw Error("single-quoted literal must contain a string");
            result="'"+JSON.stringify(value).slice(1,-1).replace(/\\\"/g,'"').replace(/'/g,"\\'")+"'";
        }
        else if (p.ref === 'js_call_001')
            result = data(q.functionRef) + '(' + q.argumentPieceList.map(x => r(x, suppress)).join(', ') + ')';
        else if (p.ref === "js_if_008") {
            let condition = r(q.conditionPiece, true);
            const conditionPiece = pm.get(q.conditionPiece);
            if (/[\r\n]/.test(condition) && /^js_condition_and_/.test(conditionPiece?.ref || "")) {
                const ids = conditionPiece.slots.conditionPieceList || conditionPiece.slots.comparisonPieceList;
                condition = ids.map(x => r(x, true)).join(" && ");
            }
            const statements = q.statementPieceList.map(id => r(id, true).trimEnd());
            if ([condition, ...statements].some(code => /[\r\n]/.test(code)))
                throw Error("single-line if requires inline children");
            result = "if(" + condition + "){" + statements.join("") + "}";
        }
        else if (p.ref === "js_function_004" && q.parameterPiece)
            result = r(q.parameterPiece, suppress) + " => " + r(q.expressionPiece, suppress);
        else if (p.ref === "js_expr_property_001")
            result = data(q.keyDefinitionOrStringRef).padEnd(propertyWidths.get(p.id) || 0) + " : " + r(q.valuePiece, suppress);
        else if (/^js_condition_and_/.test(p.ref)) {
            let ids = q.conditionPieceList || q.comparisonPieceList;
            let parts = ids.map(x => { let b = pm.get(x); if (b.ref === "js_expr_binary_001") {
                let op = pm.get(b.slots.operatorPiece);
                if (["js_op_equal_001", "js_op_strict_equal_001", "js_op_not_equal_001", "js_op_greater_001", "js_op_less_001", "js_op_greater_equal_001", "js_op_less_equal_001"].includes(op.ref))
                    return { left: r(b.slots.leftPiece, suppress), op: r(b.slots.operatorPiece, suppress), right: r(b.slots.rightPiece, suppress) };
            } return { plain: r(x, suppress) }; });
            let width = Math.max(0, ...parts.filter(x => x.left).map(x => x.left.length)), ow = Math.max(0, ...parts.filter(x => x.op).map(x => x.op.length));
            let rows = parts.map(x => x.plain || x.left.padEnd(width) + " " + x.op.padEnd(ow) + " " + x.right), max = Math.max(...rows.map(x => x.length));
            result = rows.map((s, i) => i === rows.length - 1 ? s : s.padEnd(max) + " &&").join("\n");
        }
        else if (p.ref === "js_expr_array_rows_001") {
            if (q.elementPieceList.length < 20) throw Error("array rows require at least 20 elements");
            const comments = (id, seen = new Set()) => {
                if (seen.has(id)) return false;
                seen.add(id);
                const piece = pm.get(id);
                return /^js_comment_/.test(piece.ref) || (layout.leading[id] || []).length > 0 || (layout.inline[id] || []).length > 0
                    || Object.entries(layout.tails).some(([key, values]) => key.startsWith(id + ":") && values.length)
                    || Object.values(piece.slots).flat().some(child => pm.has(child) && comments(child, seen));
            };
            const codes = q.elementPieceList.map(id => r(id, suppress).trimEnd());
            if (codes.some(code => /[\r\n]/.test(code)) || q.elementPieceList.some(id => comments(id))) throw Error("array rows require single-line elements without owned comments");
            const rows = [];
            for (let i = 0; i < codes.length; i += 5) rows.push(codes.slice(i, i + 5).join(", "));
            result = "[\n" + ind("  " + rows.join("\n, ")) + "\n]";
        }
        else if (p.ref === "js_if_003") {
            const rows=[1,2,3].map(i=>({condition:r(q["conditionPiece_"+i],true),call:r(q["callPiece_"+i],true),meaning:data(q["conditionMeaningRef_"+i]),description:data(q["functionDescriptionRef_"+i])}));
            if(rows.some(x=>/[\r\n]/.test(x.condition+x.call)||!x.call.endsWith(")")))throw Error("compact if requires single-line conditions and calls");
            const conditionWidth=Math.max(...rows.map(x=>x.condition.length)),callWidth=Math.max(...rows.map(x=>x.call.length));
            result=rows.map(x=>"//"+x.meaning+"の場合").join("\n")+"\n"+rows.map((x,i)=>(i?"else if":"     if")+"("+x.condition.padEnd(conditionWidth)+"){"+x.call.slice(0,-1)+" ".repeat(callWidth-x.call.length)+");}  //"+x.description).join("\n");
        }
        else if (p.ref === "js_declaration_item_001") {
            let name = data(q.variableDefinitionRef), prefix = name.padEnd(alignment.assignment[p.id]?.leftWidth || name.length) + " = ", text = q.initializerPiece ? r(q.initializerPiece, suppress) : "";
            if (q.initializerPiece && isAndExpression(q.initializerPiece)) {
                let decl = [...pm.values()].find(x => x.slots.declarationItemPieceList?.includes(p.id));
                let kw = decl?.ref === "js_declare_003" ? 6 : 4;
                text = text.replace(/\n/g, "\n" + " ".repeat(prefix.length + kw));
            }
            result = q.initializerPiece ? prefix + text : data(q.variableDefinitionRef);
        }
        else if (["js_assign_003", "js_assign_add_001"].includes(p.ref)) {
            let left = r(q.targetPiece, suppress), prefix = left.padEnd(alignment.assignment[p.id]?.leftWidth || left.length) + (p.ref === "js_assign_003" ? " = " : " += "), right = r(q.valuePiece, suppress);
            if (isAndExpression(q.valuePiece))
                right = right.replace(/\n/g, "\n" + " ".repeat(prefix.length));
            result = prefix + right;
        }
        else if (p.ref === "js_expr_element_001" && alignment.subscript[p.id])
            result = r(q.receiverPiece, suppress) + "[" + r(q.indexPiece, suppress).padEnd(alignment.subscript[p.id].indexWidth) + "]";
        else {
            let template = registry.get(p.ref)?.template;
            if (!template)
                throw Error("no template " + p.ref);
            result = template.replace(/<([\w]+)>/g, (all, key) => {
                let value = q[key];
                if (value === undefined)
                    throw Error(p.ref + " missing " + key);
                if (Array.isArray(value)) {
                    if (!suppress && blank.plans[p.id + ":" + key] && !["parameterPieceList","argumentPieceList","elementPieceList","propertyPieceList"].includes(key))
                        return ind(joinPlan(p.id + ":" + key));
                    let items = value.map(x => r(x, suppress).trimEnd());
                    let tail = suppress ? [] : layout.tails[p.id + ":" + key] || [];
                    if (tail.length)
                        items.push(...tail.map(x => r(x, true)));
                    if (key === "parameterPieceList") {
                        let inline = p.ref === "js_function_005" || (g.composition?.rules || []).some(rule => /^js_structure_server_00[234]$/.test(rule.ref) && rule.ids.includes(p.id)) && p.ref === "js_method_001" || (g.inlineParameters || []).includes(p.id);
                        return inline ? items.join(", ") : items.length ? "\n" + ind("  " + items.join("\n, ")) + "\n" : "";
                    }
                    if (/^(statementPieceList|classMemberPieceList|tryStatementPieceList|catchStatementPieceList|finallyStatementPieceList)$/.test(key))
                        return ind(items.join("\n"));
                    if (["elementPieceList", "propertyPieceList"].includes(key)) {
                        if (p.ref === "js_expr_array_001") {
                            const rows = pathArrays.render(p.id, r);
                            if (rows !== null) return rows ? "\n" + ind(rows) + "\n" : "";
                        }
                        let codes = value.map(x => r(x, suppress).trimEnd()), more = tail.length ? "\n" + tail.map(x => r(x, true)).join("\n") : "";
                        const list=(g.composition?.rules||[]).find(rule=>/^js_list_00[123]$/.test(rule.ref)&&rule.ids[0]===p.id&&rule.roles?.slot===key);
                        if (commentCodeDepth > 0 && list?.roles.layout === 'inline' && !more) return codes.join(', ');
                        const separator=list?.roles.layout==='trailing-comma'?',\n':'\n, ',suffix=list?.roles.trailingComma?',':'';
                        if (p.ref === "js_expr_array_001" && list?.roles.layout === "leading-comma" && value.some(id => (layout.leading[id] || []).length)) {
                            const rows = value.map((id, index) => {
                                const headings = (layout.leading[id] || []).map(note => r(note, true)).join("\n");
                                const item = (index ? ", " : "") + r(id, suppress, true).trimEnd();
                                return (headings ? headings + "\n" : "") + item;
                            });
                            return "\n" + ind(rows.join("\n") + suffix + more) + "\n";
                        }
                        return codes.length > 1 || more || codes.some(s => s.includes("\n") || s.includes("//")) ? "\n" + ind((codes.length ? "  " + (list?.roles.layout==='trailing-comma'?codes.map((code,index)=>(index<codes.length-1||list.roles.trailingComma)?commaBeforeOwnedInline(code,value[index]):code).join('\n'):codes.join(separator)+suffix) : "") + more) + "\n" : codes.join(", ");
                    }
                    return value.map((x, i) => { let text = r(x, suppress); return key === "argumentPieceList" && alignment.argument[p.id] && !text.includes("\n") ? text.padEnd(alignment.argument[p.id].widths[i]) : text; }).join(", ") + (tail.length ? "\n" + tail.map(x => r(x, true)).join("\n") + "\n" : "");
                }
                if (pm.has(value)) {
                    let text = r(value, suppress);
                    if(key==='receiverPiece'&&p.ref==='js_expr_member_001'&&memberWidths.has(p.id))text=text.padEnd(memberWidths.get(p.id));
                    if (["calleePiece", "constructorPiece"].includes(key) && alignment.call[p.id])
                        text = text.padEnd(alignment.call[p.id].calleeWidth);
                    if (isAndExpression(value)) {
                        let prefix = template.slice(0, template.indexOf("<" + key + ">")).replace(/<([\w]+)>/g, (a, k) => pm.has(q[k]) ? r(q[k], suppress) : data(q[k], k));
                        let column = prefix.split("\n").at(-1).length;
                        const multilineOrPrefix = p.ref === "js_expr_binary_001"
                            && pm.get(p.slots.operatorPiece)?.ref === "js_op_or_001" && prefix.includes("\n");
                        const condition = pm.get(value);
                        const multilineOrCondition = p.ref === "js_if_007" && condition?.ref === "js_expr_binary_001"
                            && pm.get(condition.slots.operatorPiece)?.ref === "js_op_or_001" && text.includes("[\n");
                        if (!multilineOrPrefix && !multilineOrCondition)
                            text = text.replace(/\n/g, "\n" + " ".repeat(column));
                    }
                    return text;
                }
                return data(value, key);
            });
            if (p.ref === "js_if_011" && pm.get(q.branchPiece)?.ref !== "js_block_001")
                result = result.replace(/^else/, "else\n");
            result = result.replace(/\{\n\n\}/g, "{\n}");
            if (p.ref === "js_class_001" && q.classMemberPieceList.length === 0 && !suppress) {
                const plan = blank.plans[p.id + ":classMemberPieceList"];
                if (plan && plan.entities.length === 0)
                    result = result.replace(/\{\n\}$/, "{\n" + "\n".repeat(plan.boundaries[0].count) + "}");
            }
        }
        if (p.ref === "js_function_005" && /[\r\n]/.test(result)) throw Error("single-line function requires an inline child");
        if (!suppress) {
            let inline = compactRules.has(id) ? [] : layout.inline[id] || [];
            if (inline.length) {
                let notes = inline.map(x => r(x, true).replace(/^\/\/\s?/, "")).join(" / ");
                result += "  //" + notes + "\n";
            }
            let leading = skipLeading ? [] : layout.leading[id] || [];
            if (leading.length)
                result = (blank.plans[id + ":leading"]?.entities.length ? joinPlan(id + ":leading") : leading.map(x => r(x, true)).join("\n")) + "\n" + result;
        }
        if (p.continuation && !compactRules.has(id)) {
            let previousClause = p.id;
            for (let next of p.continuation) {
                const previous = pm.get(previousClause);
                const connection = (g.branchConnections || []).find(c => [previous.id, previous.slots.branchPiece, previous.slots.statementPiece].includes(c.previous) && c.next === next);
                let spacing = connection?.space || 0;
                if (connection?.headingOutput) {
                    const prior = result.trimEnd();
                    if (!prior.endsWith('}')) throw Error('branch heading requires a block closing brace: ' + p.id);
                    const headings = connection.comments.map(id => r(id, true).replace(/^\u0001/gm, '')).join('\n');
                    result = prior.slice(0, -1) + headings + '\n}';
                }
                result = result.trimEnd() + (result.trimEnd().endsWith("}") ? " ".repeat(spacing) : "\n") + r(next, suppress);
                previousClause = next;
            }
        }
        if (branchHeadingIds.has(id))
            result = result.split("\n").map(x => "\u0001" + x).join("\n");
        if (annotate && commentCodeDepth === 0 && !suppress && !skipAnnotation && !blocked.has(p.id) && /^(js_import_named_|js_export_named_|js_statement_|js_method_|js_constructor_|js_field_|js_class_|js_return_|js_if_00[1235789]|js_loop_|js_try_|js_break|js_continue)/.test(p.ref))
            result = annotation(p.id) + result;
        if (commentTrace && p.ref.startsWith('js_comment_')) commentTrace.set(id, result);
        return result;
    }
    function joinPlan(key) {
        const plan = blank.plans[key];
        if (!plan) return "";
        const automaticIndex = key === 'FILE:roots' ? require('./function-index.cjs').renderIndex({graph:g,spacing:blank,comments:layout},registry,id=>r(id,true).trimEnd()) : null;
        const starts = new Map((plan.annotationGroups || []).map(group => [group.ids[0], group]));
        const grouped = new Set((plan.annotationGroups || []).flatMap(group => group.ids));
        const conditionGroups = (g.composition.rules || []).filter(rule => rule.ref === 'js_if_guard_group_001' && rule.roles.guards.every(id => plan.entities.some(entity => entity.id === id)));
        const conditionStarts = new Map(conditionGroups.map(rule => [rule.ids[0],rule]));
        const conditionMembers = new Set(conditionGroups.flatMap(rule => rule.roles.guards));

        const inlineWidths = new Map();
        const inlineDisplayOwners = new Set();
        const displayWidth = text => [...text].reduce((sum, c) => sum + (/\p{Mark}/u.test(c) ? 0 : c.codePointAt(0) > 0xff ? 2 : 1), 0);
        for (const group of alignment.groups.filter(group => group.ref === 'js_comment_inline_001' && group.ids.every(id => plan.entities.some(entity => entity.id === id)))) {
            const codes = group.ids.map(id => r(id, true).trimEnd());
            if (codes.some(code => /[\r\n]/.test(code))) continue;
            const width = Math.max(...codes.map(displayWidth));
            group.ids.forEach(id => { inlineWidths.set(id, width); inlineDisplayOwners.add(id); });
        }
        for (const rule of g.composition.rules.filter(rule => ['js_init_group_001','js_assign_002'].includes(rule.ref) && rule.ids.every(id => plan.entities.some(entity => entity.id === id)))) {
            const codes = rule.ids.map(id => r(id,true).trimEnd());
            if (codes.some(code => /[\r\n]/.test(code))) continue;
            const width = Math.max(...codes.map(code => code.length));
            rule.ids.forEach(id => { if (!inlineDisplayOwners.has(id)) inlineWidths.set(id,width); });
        }
        function alignInline(text,id) {
            if (!inlineWidths.has(id) || !(layout.inline[id] || []).length) return text;
            const notes = layout.inline[id].map(id => r(id,true).replace(/^\/\/\s?/,'')).join(' / ');
            const suffix = '  //' + notes, rows = text.split('\n'), last = rows.at(-1);
            if (last.endsWith(suffix)) {
                const code = last.slice(0, -suffix.length);
                const width = inlineDisplayOwners.has(id) ? displayWidth(code) : code.length;
                rows[rows.length-1] = code + ' '.repeat(Math.max(0, inlineWidths.get(id) - width)) + suffix;
            }
            return rows.join('\n');
        }

        let out = "";
        const firstCode = key === 'FILE:roots' ? plan.entities.find(entity => !entity.comment)?.id : null;
        for (let i = 0; i < plan.entities.length; i++) {
            const entity = plan.entities[i], group = starts.get(entity.id);
            if (automaticIndex && i === automaticIndex.start) {
                out += "\n".repeat((i ? 1 : 0) + plan.boundaries[i].count) + automaticIndex.text;
                i = automaticIndex.end;
                continue;
            }
            const active = annotate && commentCodeDepth === 0;
            const prefix = active && group ? group.ids.map(annotation).join("") : "";
            let text = prefix + (conditionStarts.has(entity.id) ? conditionStarts.get(entity.id).roles.prefixComments.map(id => r(id,true)).join('\n') + '\n' : '')
                + alignInline(r(entity.id, entity.comment, !entity.leading || conditionMembers.has(entity.id), active && grouped.has(entity.id)).trimEnd(),entity.id);
            if (sourceLayout && key === 'FILE:roots') {
                if (active && entity.id === firstCode) text = fileAnnotation + (g.roots[0] === entity.id ? '' : annotation(g.roots[0])) + text;
                const indent = sourceIndents.get(entity.id);
                text = text.split('\n').map(line => line ? ' '.repeat(indent) + line : line).join('\n');
            }
            out += "\n".repeat((i ? 1 : 0) + plan.boundaries[i].count) +
                (positions ? '⟦' + entity.id + '⟧' + text + '⟦/' + entity.id + '⟧' : text);
        }
        if (plan.entities.length) out += "\n".repeat(plan.boundaries.at(-1).count);
        return out;
    }
    // Executable roots receive their annotation in r(). Keep the standalone
    // prefix only for roots (comments/wrappers) that are not annotated there.
    const firstRoot = pm.get(g.roots[0]);
    const rootHasInlineAnnotation = !blocked.has(firstRoot.id)
        && /^(js_import_named_|js_export_named_|js_statement_|js_method_|js_constructor_|js_field_|js_class_|js_return_|js_if_00[3789]|js_loop_|js_try_|js_break|js_continue)/.test(firstRoot.ref)
        && blank.plans["FILE:roots"].entities.some(entity => entity.id === firstRoot.id && !entity.comment);
    const output = pathArrays.finish((annotate && !sourceLayout && !rootHasInlineAnnotation ? annotation(firstRoot.id) : "") + joinPlan("FILE:roots") + "\n");
    if (!positions) return output;
    let removed = 0;
    return output.replace(/⟦(\/?\w+)⟧/g, (mark, id, at) => {
        positions.set(id, at - removed);
        removed += mark.length;
        return '';
    });
}

module.exports = renderGraph;
