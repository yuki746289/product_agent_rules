// @piece js_file_001@draft-2 children=js_assign_add_001@draft-2,js_blank_001@draft-1,js_blank_005@draft-1,js_blank_007@draft-1,js_blank_008@draft-1,js_blank_013@draft-1,js_comment_condition_001@draft-1,js_comment_divider_001@draft-1,js_comment_function_001@draft-1,js_comment_process_001@draft-1,js_comment_section_001@draft-3,js_declaration_item_001@draft-2,js_declare_001@draft-2,js_end_001@draft-2,js_expr_binary_001@draft-3,js_expr_element_001@draft-2,js_expr_identifier_001@draft-2,js_expr_increment_001@draft-2,js_expr_member_001@draft-2,js_function_001@draft-3,js_if_007@draft-3,js_loop_for_002@draft-1,js_op_greater_001@draft-2,js_op_less_001@draft-2,js_parameter_001@draft-2,js_return_001@draft-2,js_statement_declare_001@draft-2,js_statement_expr_001@draft-2,js_value_literal_001@draft-1
// @piece js_comment_function_001@draft-1 use=CFunction
/////////////////////////////////////////////////////////////////////
//
//  正数金額合計取得
//
/////////////////////////////////////////////////////////////////////
// @piece js_statement_declare_001@draft-2 use=SFunction children=js_declare_001@draft-2,js_declaration_item_001@draft-2,js_function_001@draft-3,js_parameter_001@draft-2,js_statement_declare_001@draft-2,js_value_literal_001@draft-1,js_end_001@draft-2,js_comment_process_001@draft-1,js_loop_for_002@draft-1,js_expr_binary_001@draft-3,js_expr_identifier_001@draft-2,js_op_less_001@draft-2,js_expr_member_001@draft-2,js_expr_increment_001@draft-2,js_expr_element_001@draft-2,js_if_007@draft-3,js_op_greater_001@draft-2,js_statement_expr_001@draft-2,js_assign_add_001@draft-2,js_comment_condition_001@draft-1,js_blank_008@draft-1,js_return_001@draft-2,js_blank_005@draft-1,js_blank_013@draft-1,js_comment_function_001@draft-1
let selectPositiveAmountTotal = function(
    listAmount
){


  /////////////////////////////////////////////////////////////////////
  //  初期化
  /////////////////////////////////////////////////////////////////////

  // @piece js_statement_declare_001@draft-2 use=SInit children=js_declare_001@draft-2,js_declaration_item_001@draft-2,js_value_literal_001@draft-1,js_end_001@draft-2,js_comment_process_001@draft-1
  //合計金額初期化
  let amountTotal = 0;


  /////////////////////////////////////////////////////////////////////
  //  金額集計
  /////////////////////////////////////////////////////////////////////

  // @piece js_loop_for_002@draft-1 use=SFor children=js_declare_001@draft-2,js_declaration_item_001@draft-2,js_value_literal_001@draft-1,js_expr_binary_001@draft-3,js_expr_identifier_001@draft-2,js_op_less_001@draft-2,js_expr_member_001@draft-2,js_expr_increment_001@draft-2,js_statement_declare_001@draft-2,js_expr_element_001@draft-2,js_end_001@draft-2,js_comment_process_001@draft-1,js_if_007@draft-3,js_op_greater_001@draft-2,js_statement_expr_001@draft-2,js_assign_add_001@draft-2,js_comment_condition_001@draft-1,js_blank_008@draft-1
  //金額一覧を先頭から順に処理
  for(let i = 0; i < listAmount.length; i++){
    // @piece js_statement_declare_001@draft-2 use=SAmount children=js_declare_001@draft-2,js_declaration_item_001@draft-2,js_expr_element_001@draft-2,js_expr_identifier_001@draft-2,js_end_001@draft-2,js_comment_process_001@draft-1
    //金額取得
    let amount = listAmount[i];
    // @piece js_if_007@draft-3 use=SIf children=js_expr_binary_001@draft-3,js_expr_identifier_001@draft-2,js_op_greater_001@draft-2,js_value_literal_001@draft-1,js_statement_expr_001@draft-2,js_assign_add_001@draft-2,js_end_001@draft-2,js_comment_condition_001@draft-1
    //金額が正数の場合
    if(amount > 0)amountTotal += amount;
  }


  /////////////////////////////////////////////////////////////////////
  //  結果返却
  /////////////////////////////////////////////////////////////////////

  // @piece js_return_001@draft-2 use=SReturn children=js_expr_identifier_001@draft-2,js_comment_process_001@draft-1
  //合計金額返却
  return amountTotal;
};
