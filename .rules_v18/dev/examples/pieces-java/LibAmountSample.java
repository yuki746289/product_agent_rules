// @piece java_file_001@1.0 use=File children=java_class_001@1.0,java_block_001@1.0,java_blank_none_001@1.0,java_method_001@1.0,java_type_name_001@1.0,java_parameter_001@1.0,java_type_array_001@1.0,java_blank_section_001@1.0,java_blank_unit_001@1.0,java_comment_section_001@1.0,java_variable_001@1.0,java_literal_integer_001@1.0,java_comment_process_001@1.0,java_for_001@1.0,java_binary_001@1.0,java_name_001@1.0,java_member_001@1.0,java_unary_001@1.0,java_array_access_001@1.0,java_if_single_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_comment_condition_001@1.0,java_return_001@1.0,java_comment_function_001@1.0
package examples.piecesjava;

// @piece java_class_001@1.0 use=Class children=java_block_001@1.0,java_blank_none_001@1.0,java_method_001@1.0,java_type_name_001@1.0,java_parameter_001@1.0,java_type_array_001@1.0,java_blank_section_001@1.0,java_blank_unit_001@1.0,java_comment_section_001@1.0,java_variable_001@1.0,java_literal_integer_001@1.0,java_comment_process_001@1.0,java_for_001@1.0,java_binary_001@1.0,java_name_001@1.0,java_member_001@1.0,java_unary_001@1.0,java_array_access_001@1.0,java_if_single_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_comment_condition_001@1.0,java_return_001@1.0,java_comment_function_001@1.0
/////////////////////////////////////////////////////////////////////////////
//
//  金額集計ライブラリ
//
/////////////////////////////////////////////////////////////////////////////
public final class LibAmountSample {
    // @piece java_method_001@1.0 use=Select children=java_type_name_001@1.0,java_parameter_001@1.0,java_type_array_001@1.0,java_block_001@1.0,java_blank_section_001@1.0,java_blank_unit_001@1.0,java_blank_none_001@1.0,java_comment_section_001@1.0,java_variable_001@1.0,java_literal_integer_001@1.0,java_comment_process_001@1.0,java_for_001@1.0,java_binary_001@1.0,java_name_001@1.0,java_member_001@1.0,java_unary_001@1.0,java_array_access_001@1.0,java_if_single_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_comment_condition_001@1.0,java_return_001@1.0,java_comment_function_001@1.0
    /////////////////////////////////////////////////////////////////////////////
    //
    //  正数金額合計取得
    //
    /////////////////////////////////////////////////////////////////////////////
    public static int selectPositiveAmountTotal(int[] listAmount) {


        /////////////////////////////////////////////////////////////////////////////
        //  初期化
        /////////////////////////////////////////////////////////////////////////////

        // @piece java_variable_001@1.0 use=Total children=java_type_name_001@1.0,java_literal_integer_001@1.0,java_comment_process_001@1.0
        //合計金額初期化
        int amountTotal = 0;


        /////////////////////////////////////////////////////////////////////////////
        //  金額集計
        /////////////////////////////////////////////////////////////////////////////

        // @piece java_for_001@1.0 use=For children=java_variable_001@1.0,java_type_name_001@1.0,java_literal_integer_001@1.0,java_binary_001@1.0,java_name_001@1.0,java_member_001@1.0,java_unary_001@1.0,java_block_001@1.0,java_blank_none_001@1.0,java_array_access_001@1.0,java_comment_process_001@1.0,java_if_single_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_comment_condition_001@1.0
        //金額ループ
        for(int i = 0; i < listAmount.length; i++){
            // @piece java_variable_001@1.0 use=Amount children=java_type_name_001@1.0,java_array_access_001@1.0,java_name_001@1.0,java_comment_process_001@1.0
            //金額取得
            int amount = listAmount[i];
            // @piece java_if_single_001@1.0 use=If children=java_binary_001@1.0,java_name_001@1.0,java_literal_integer_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_comment_condition_001@1.0
            //金額が正数の場合
            if(amount > 0)amountTotal += amount;
        }


        /////////////////////////////////////////////////////////////////////////////
        //  結果返却
        /////////////////////////////////////////////////////////////////////////////

        // @piece java_return_001@1.0 use=Return children=java_name_001@1.0,java_comment_process_001@1.0
        //合計金額返却
        return amountTotal;
    }
}
