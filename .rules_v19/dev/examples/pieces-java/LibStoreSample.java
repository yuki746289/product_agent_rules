// @piece java_file_001@1.0 use=File children=java_class_001@1.0,java_block_001@1.0,java_blank_none_001@1.0,java_blank_section_001@1.0,java_variable_001@1.0,java_type_generic_001@1.0,java_type_name_001@1.0,java_constructor_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_member_001@1.0,java_this_001@1.0,java_new_001@1.0,java_comment_process_001@1.0,java_comment_function_001@1.0,java_method_001@1.0,java_parameter_001@1.0,java_call_001@1.0,java_name_001@1.0,java_blank_unit_001@1.0,java_if_single_001@1.0,java_binary_001@1.0,java_null_001@1.0,java_literal_integer_001@1.0,java_comment_condition_001@1.0,java_return_001@1.0
package examples.piecesjava;

// @piece java_class_001@1.0 use=Class children=java_block_001@1.0,java_blank_none_001@1.0,java_blank_section_001@1.0,java_variable_001@1.0,java_type_generic_001@1.0,java_type_name_001@1.0,java_constructor_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_member_001@1.0,java_this_001@1.0,java_new_001@1.0,java_comment_process_001@1.0,java_comment_function_001@1.0,java_method_001@1.0,java_parameter_001@1.0,java_call_001@1.0,java_name_001@1.0,java_blank_unit_001@1.0,java_if_single_001@1.0,java_binary_001@1.0,java_null_001@1.0,java_literal_integer_001@1.0,java_comment_condition_001@1.0,java_return_001@1.0
/////////////////////////////////////////////////////////////////////////////
//
//  金額保持ライブラリ
//
/////////////////////////////////////////////////////////////////////////////
public final class LibStoreSample {
    // @piece java_variable_001@1.0 use=Field children=java_type_generic_001@1.0,java_type_name_001@1.0
    private java.util.Map<String, Integer> mapAmount;


    // @piece java_constructor_001@1.0 use=Constructor children=java_block_001@1.0,java_blank_none_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_member_001@1.0,java_this_001@1.0,java_new_001@1.0,java_type_generic_001@1.0,java_type_name_001@1.0,java_comment_process_001@1.0,java_comment_function_001@1.0
    /////////////////////////////////////////////////////////////////////////////
    //
    //  初期化
    //
    /////////////////////////////////////////////////////////////////////////////
    public LibStoreSample() {
        // @piece java_statement_001@1.0 use=Init children=java_assign_001@1.0,java_member_001@1.0,java_this_001@1.0,java_new_001@1.0,java_type_generic_001@1.0,java_type_name_001@1.0,java_comment_process_001@1.0
        //初期化
        this.mapAmount = new java.util.HashMap<String, Integer>();
    }


    // @piece java_method_001@1.0 use=Regist children=java_type_name_001@1.0,java_parameter_001@1.0,java_block_001@1.0,java_blank_none_001@1.0,java_statement_001@1.0,java_call_001@1.0,java_member_001@1.0,java_this_001@1.0,java_name_001@1.0,java_comment_process_001@1.0,java_comment_function_001@1.0
    /////////////////////////////////////////////////////////////////////////////
    //
    //  金額登録
    //
    /////////////////////////////////////////////////////////////////////////////
    public void registAmount(
          String key
        , int amount
    ) {
        // @piece java_statement_001@1.0 use=Put children=java_call_001@1.0,java_member_001@1.0,java_this_001@1.0,java_name_001@1.0,java_comment_process_001@1.0
        //登録
        this.mapAmount.put(key, amount);  //金額
    }


    // @piece java_method_001@1.0 use=Select children=java_type_name_001@1.0,java_parameter_001@1.0,java_block_001@1.0,java_blank_unit_001@1.0,java_blank_none_001@1.0,java_variable_001@1.0,java_call_001@1.0,java_member_001@1.0,java_this_001@1.0,java_name_001@1.0,java_comment_process_001@1.0,java_if_single_001@1.0,java_binary_001@1.0,java_null_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_literal_integer_001@1.0,java_comment_condition_001@1.0,java_return_001@1.0,java_comment_function_001@1.0
    /////////////////////////////////////////////////////////////////////////////
    //
    //  金額取得
    //
    /////////////////////////////////////////////////////////////////////////////
    public int selectAmount(String key) {

        // @piece java_variable_001@1.0 use=Obtained children=java_type_name_001@1.0,java_call_001@1.0,java_member_001@1.0,java_this_001@1.0,java_name_001@1.0,java_comment_process_001@1.0
        //金額取得
        Integer amount = this.mapAmount.get(key);

        // @piece java_if_single_001@1.0 use=IfDefault children=java_binary_001@1.0,java_name_001@1.0,java_null_001@1.0,java_statement_001@1.0,java_assign_001@1.0,java_literal_integer_001@1.0,java_comment_condition_001@1.0,java_comment_process_001@1.0
        //金額が未登録の場合
        //既定金額設定
        if(amount == null)amount = 0;

        // @piece java_return_001@1.0 use=Return children=java_name_001@1.0,java_comment_process_001@1.0
        //金額返却
        return amount;
    }
}
