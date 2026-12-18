'use strict';

function isPrior(model) {
  return /^\.rules\/dev\/reference\/js\/1\.(?:[0-9]|1[0-8])\//.test(model?.references?.manifestPath);
}

function isProduct(model) {
  return /^\.rules\/dev\/reference\/js\/1\.2[567]\//.test(model?.references?.manifestPath) &&
    model.target.path.startsWith('WebContent/');
}

// 分類は製品固有のディレクトリ名から推測せず、正本のルートを使う。
function fileKind(model) {
  const { roots, pieces } = model.graph;
  return pieces.find(piece => piece.id === roots[0])?.ref;
}

module.exports = { isPrior, isProduct, fileKind };
