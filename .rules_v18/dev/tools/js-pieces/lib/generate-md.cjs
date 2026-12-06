'use strict';
const path = require("node:path");
const href = value => value.split("/").map(part => encodeURIComponent(part).replace(/[!'()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase())).join("/");
module.exports = function generateMd(m, root, mdp, man) { const cell = x => (typeof x === "string" ? x : JSON.stringify(x)).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\|/g, "&#124;").replace(/\[/g, "&#91;").replace(/\]/g, "&#93;").replace(/\r?\n/g, "<br>"); return (function (m) { var filename = path.basename(mdp).replace(/md$/, 'json'); var manifestLink = path.relative(path.dirname(mdp), path.resolve(root, m.references.manifestPath)).replaceAll('\\', '/'); var out = '# ' + cell(m.graph.name) + ' ピースリファレンス\n\n<a id="toc"></a>\n## 目次\n\n- [対象・参照](#target)\n- [定義](#defs)\n- [実装ピース](#pieces)\n- [構成と接続](#composition)\n- [コメント所属](#comments)\n- [配置・空行](#spacing)\n\n<a id="target"></a>\n## 対象・参照\n\n正本：[' + filename + '](' + href(filename) + ')。このMDは正本JSONから生成する。\n\n|項目|定義|\n|---|---|\n|形式|' + m.format + ' ' + m.formatVersion + '|\n|出力先|' + m.target.path + '|\n|文字コード・改行|' + JSON.stringify(m.target) + '|\n|参照集合|[採用一覧](' + href(manifestLink) + ')|\n|参照SHA-256|' + m.references.manifestSha256 + '|\n\n'; var groups = new Map; for (var d of m.graph.defs) {
    if (!groups.has(d.role))
        groups.set(d.role, []);
    groups.get(d.role).push(d);
} out += '<a id="defs"></a>\n## 定義\n\n'; for (var [role, defs] of groups) {
    out += '### ' + role + '\n\n|ID|値|型・所属・参照区分|\n|---|---|---|\n';
    for (var d of defs) {
        var { id, role: unusedRole, value, ...meta } = d;
        out += '|<a id="' + id + '"></a>' + id + '|' + cell(value) + '|' + cell(meta) + '|\n';
    }
    out += '\n[目次へ戻る](#toc)\n\n';
} out += '<a id="pieces"></a>\n## 実装ピース\n\n'; groups = new Map; for (var p of m.graph.pieces) {
    if (!groups.has(p.ref))
        groups.set(p.ref, []);
    groups.get(p.ref).push(p);
} for (var [ref, ps] of groups) {
    var entry = man.definitions.find(d => d.id === ref);
    var rel = path.relative(path.dirname(mdp), path.resolve(root, path.dirname(m.references.manifestPath), entry.file)).replaceAll('\\', '/');
    out += '### ' + ref + '\n\n参照：[' + ref + '@' + ps[0].version + '](' + href(rel) + '#' + ref + ')\n\n|使用箇所ID|入力・接続|\n|---|---|\n';
    for (var p of ps) {
        var { id, ...data } = p;
        out += '|<a id="' + id + '"></a>' + id + '|' + cell(data) + '|\n';
    }
    out += '\n[目次へ戻る](#toc)\n\n';
} out += '<a id="composition"></a>\n## 構成と接続\n\n|分類|定義|\n|---|---|\n'; for (var key of ['roots', 'composition', 'inlineParameters', 'branchConnections', 'alignment'])
    out += '|' + key + '|' + cell(m.graph[key]) + '|\n'; out += '\n[目次へ戻る](#toc)\n\n<a id="comments"></a>\n## コメント所属\n\n'; for (var [kind, table] of Object.entries(m.comments)) {
    out += '### ' + kind + '\n\n|所属・位置|コメントID|\n|---|---|\n';
    for (var [owner, ids] of Object.entries(table))
        if (ids.length)
            out += '|' + owner + '|' + cell(ids) + '|\n';
    out += '\n';
} out += '[目次へ戻る](#toc)\n\n<a id="spacing"></a>\n## 配置・空行\n\n'; for (var [key, plan] of Object.entries(m.spacing.plans)) {
    out += '### ' + key + '\n\n|順|配置ID|種別|\n|---|---|---|\n';
    plan.entities.forEach((e, i) => out += '|' + (i + 1) + '|' + e.id + '|' + (e.comment ? 'コメント' : 'コード') + '|\n');
    if (plan.annotationGroups?.length) {
        out += '\n|処理目的|注記を先頭へまとめる使用箇所ID（順序固定）|\n|---|---|\n';
        for (const group of plan.annotationGroups)
            out += '|' + cell(group.purpose) + '|' + cell(group.ids) + '|\n';
    }
    out += '\n|前|後|空行数|ピース|\n|---|---|---:|---|\n';
    for (var b of plan.boundaries)
        out += '|' + (b.before || '先頭') + '|' + (b.after || '末尾') + '|' + b.count + '|' + b.ref + '@' + b.version + '|\n';
    out += '\n';
}
const automaticIndex=require('./function-index.cjs').indexData(m,new Map(man.definitions.map(entry=>[entry.id,entry])));
if(automaticIndex){
 out=out.replace('- [配置・空行](#spacing)','- [配置・空行](#spacing)\n- [自動関数一覧](#function-index)');
 out+='\n<a id="function-index"></a>\n## 自動関数一覧\n\n構成：js_comment_index_auto_001@'+automaticIndex.rule.version+'。'+(automaticIndex.rule.roles.scope==='file-named-functions'?'ファイル直下の名前付き関数を正本から取得する。':'内部関数・無名コールバックを含む全実関数を正本から取得する。')+'\n\n|使用箇所|名前|引数順|所属|分類|説明|\n|---|---|---|---|---|---|\n';
 for(const row of automaticIndex.rows)out+='|'+[row.pieceId,row.name??'無名コールバック',row.parameters.map(p=>p.name).join(', ')||'なし',row.ownerPieceId??'ファイル',automaticIndex.sections.find(s=>s.id===row.sectionPieceId).label,row.description].map(cell).join('|')+'|\n';
}
return out; })(m); };
