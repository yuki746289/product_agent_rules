'use strict';

// Registered graph expansion; no source-code or Markdown fallback input.
function renderGraph(g, registry, layout, blank, annotate = false) {
    let pm = new Map(g.pieces.map(x => [x.id, x])), dm = new Map(g.defs.map(x => [x.id, x])), propertyWidths = new Map();
    for (let owner of g.pieces)
        if (owner.slots.propertyPieceList) {
            let props = owner.slots.propertyPieceList.map(id => pm.get(id)).filter(p => p.ref === "js_expr_property_001"), width = Math.max(0, ...props.map(p => data(p.slots.keyDefinitionOrStringRef).length));
            for (let p of props)
                propertyWidths.set(p.id, width);
        }
    let alignment = g.alignment || { groups: [], assignment: {}, call: {}, argument: {}, subscript: {} }, blocked = new Set(), childMemo = new Map();
    for (let p of g.pieces)
        if (["js_if_007", "js_if_010", "js_if_011", "js_loop_for_001"].includes(p.ref)) {
            for (let k of ["statementPiece", "branchPiece"])
                if (p.slots[k] && pm.get(p.slots[k])?.ref !== "js_block_001")
                    blocked.add(p.slots[k]);
        }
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
        if (rule.ids.includes(id)) {
            let tag = rule.ref + '@' + rule.version;
            if (!unique.has(tag)) {
                unique.add(tag);
                out.push(tag);
            }
        } childMemo.set(id, out); return out; }
    function annotation(id) { let p = pm.get(id), rows = []; for (let rule of g.composition?.rules || [])
        if (rule.ids.includes(id))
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
                return s.value === "wide" ? "/********************************************************************" : "/**";
            if (s.kind === "block-close")
                return s.value === "wide" ? "********************************************************************/" : "*/";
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
        if (p.ref === 'js_comment_parameter_001') {
            let name = data(q.parameterDefinitionRef), meaning = data(q.parameterMeaningRef, 'parameterMeaningRef');
            let owner = Object.entries(layout.leading).find(([owner, ids]) => ids.includes(id));
            let peers = owner ? owner[1].map(x => pm.get(x)).filter(x => x.ref === 'js_comment_parameter_001') : [p];
            let width = Math.max(...peers.map(x => data(x.slots.parameterDefinitionRef).length));
            return data(q.parameterPrefixStyleRef) + name.padEnd(width) + ' : ' + meaning;
        }
        if (p.ref === 'js_comment_content_001')
            return r(q.registeredCommentContentPiece, true).replace(/^\/\/\s?/, '');
        if (p.ref === "js_comment_index_001") {
            let name = data(q.functionDescriptionRef, "functionDescriptionRef"), sig = r(q.functionSignaturePiece, true);
            return "//      " + name + "\n" + sig.split("\n").map(s => "//      " + s).join("\n");
        }
        if (p.ref === "js_comment_signature_001")
            return data(q.functionDefinitionRef) + "(" + q.parameterPieceList.map(x => r(x, true)).join(", ") + ");";
        if (p.ref === "js_comment_disabled_001" || p.ref === "js_comment_code_example_001") {
            let code = commentCode(q.registeredCodePiece), prefix = p.ref === "js_comment_disabled_001" ? data(q.disabledPrefixStyleRef) : "//  ";
            return code.split("\n").map(s => prefix + s).join("\n");
        }
        if (p.ref === "js_comment_id_001") {
            let s = r(q.commentContentPiece, true).replace(/^\/\/\s?/, "");
            return "// " + data(q.designIdRefList) + " " + s;
        }
        if (p.ref === "js_comment_major_001") {
            let content = q.blockContentPieceList.map(x => r(x, true)).join("\n").split("\n").filter(Boolean).map(x => "* " + x.replace(/^\/\/\s?/, "")).join("\n");
            if (content.includes('*/') || data(q.sectionMeaningRef).includes('*/')) throw Error('block comment input contains a closing delimiter: ' + id);
            return data(q.blockOpenStyleRef) + "\n*\n*\n*  " + data(q.sectionMeaningRef) + "\n*\n" + (content ? content + "\n" : "") + "*\n" + data(q.blockCloseStyleRef);
        }
        return registry.get(p.ref).template.replace(/<([\w]+)>/g, (a, k) => { let v = q[k]; if (v === undefined)
            throw Error(p.ref + " missing " + k); return Array.isArray(v) ? v.map(x => pm.has(x) ? r(x, true) : data(x, k)).join("\n") : pm.has(v) ? r(v, true) : data(v, k); });
    }
    function r(id, suppress = false, skipLeading = false) {
        let p = pm.get(id);
        if (!p)
            throw Error("missing " + id);
        let q = p.slots, result;
        if (p.ref.startsWith("js_comment_"))
            result = ctext(id);
        else if (p.ref === 'js_call_001')
            result = data(q.functionRef) + '(' + q.argumentPieceList.map(x => r(x, suppress)).join(', ') + ')';
        else if (p.ref === 'js_expr_property_001')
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
        else if (p.ref === "js_declaration_item_001") {
            let name = data(q.variableDefinitionRef), prefix = name.padEnd(alignment.assignment[p.id]?.leftWidth || name.length) + " = ", text = q.initializerPiece ? r(q.initializerPiece, suppress) : "";
            if (q.initializerPiece && /^js_condition_and_/.test(pm.get(q.initializerPiece).ref)) {
                let decl = [...pm.values()].find(x => x.slots.declarationItemPieceList?.includes(p.id));
                let kw = decl?.ref === "js_declare_003" ? 6 : 4;
                text = text.replace(/\n/g, "\n" + " ".repeat(prefix.length + kw));
            }
            result = q.initializerPiece ? prefix + text : data(q.variableDefinitionRef);
        }
        else if (["js_assign_003", "js_assign_add_001"].includes(p.ref)) {
            let left = r(q.targetPiece, suppress), prefix = left.padEnd(alignment.assignment[p.id]?.leftWidth || left.length) + (p.ref === "js_assign_003" ? " = " : " += "), right = r(q.valuePiece, suppress);
            if (/^js_condition_and_/.test(pm.get(q.valuePiece).ref))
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
                    if (!suppress && blank.plans[p.id + ":" + key])
                        return ind(joinPlan(p.id + ":" + key));
                    let items = value.map(x => r(x, suppress).trimEnd());
                    let tail = suppress ? [] : layout.tails[p.id + ":" + key] || [];
                    if (tail.length)
                        items.push(...tail.map(x => r(x, true)));
                    if (key === "parameterPieceList") {
                        let inline = (g.composition?.rules || []).some(rule => /^js_structure_server_00[234]$/.test(rule.ref) && rule.ids.includes(p.id)) && p.ref === "js_method_001" || (g.inlineParameters || []).includes(p.id);
                        return inline ? items.join(", ") : items.length ? "\n" + ind("  " + items.join("\n, ")) + "\n" : "";
                    }
                    if (/^(statementPieceList|classMemberPieceList|tryStatementPieceList|catchStatementPieceList|finallyStatementPieceList)$/.test(key))
                        return ind(items.join("\n"));
                    if (["elementPieceList", "propertyPieceList"].includes(key)) {
                        let codes = value.map(x => r(x, suppress).trimEnd()), more = tail.length ? "\n" + tail.map(x => r(x, true)).join("\n") : "";
                        return codes.length > 1 || more || codes.some(s => s.includes("\n") || s.includes("//")) ? "\n" + ind((codes.length ? "  " + codes.join("\n, ") : "") + more) + "\n" : codes.join(", ");
                    }
                    return value.map((x, i) => { let text = r(x, suppress); return key === "argumentPieceList" && alignment.argument[p.id] && !text.includes("\n") ? text.padEnd(alignment.argument[p.id].widths[i]) : text; }).join(", ") + (tail.length ? "\n" + tail.map(x => r(x, true)).join("\n") + "\n" : "");
                }
                if (pm.has(value)) {
                    let text = r(value, suppress);
                    if (["calleePiece", "constructorPiece"].includes(key) && alignment.call[p.id])
                        text = text.padEnd(alignment.call[p.id].calleeWidth);
                    if (/^js_condition_and_/.test(pm.get(value).ref)) {
                        let prefix = template.slice(0, template.indexOf("<" + key + ">")).replace(/<([\w]+)>/g, (a, k) => pm.has(q[k]) ? r(q[k], suppress) : data(q[k], k));
                        let column = prefix.split("\n").at(-1).length;
                        text = text.replace(/\n/g, "\n" + " ".repeat(column));
                    }
                    return text;
                }
                return data(value, key);
            });
            if (p.ref === "js_if_011" && pm.get(q.branchPiece)?.ref !== "js_block_001")
                result = result.replace(/^else/, "else\n");
            result = result.replace(/\{\n\n\}/g, "{\n}");
        }
        if (!suppress) {
            let inline = layout.inline[id] || [];
            if (inline.length) {
                let notes = inline.map(x => r(x, true).replace(/^\/\/\s?/, "")).join(" / ");
                result += "  //" + notes + "\n";
            }
            let leading = skipLeading ? [] : layout.leading[id] || [];
            if (leading.length)
                result = (blank.plans[id + ":leading"]?.entities.length ? joinPlan(id + ":leading") : leading.map(x => r(x, true)).join("\n")) + "\n" + result;
        }
        if (p.continuation) {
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
        if (annotate && commentCodeDepth === 0 && !suppress && !blocked.has(p.id) && /^(js_statement_|js_method_|js_constructor_|js_field_|js_class_|js_return_|js_if_00[789]|js_loop_|js_try_|js_break|js_continue)/.test(p.ref))
            result = annotation(p.id) + result;
        return result;
    }
    function joinPlan(key) { let plan = blank.plans[key]; if (!plan)
        return ""; let out = ""; for (let i = 0; i < plan.entities.length; i++) {
        let e = plan.entities[i];
        out += "\n".repeat((i ? 1 : 0) + plan.boundaries[i].count) + r(e.id, e.comment, !e.leading).trimEnd();
    } if (plan.entities.length)
        out += "\n".repeat(plan.boundaries.at(-1).count); return out; }
    return (annotate ? annotation(g.roots[0]) : "") + joinPlan("FILE:roots") + "\n";
}

module.exports = renderGraph;
