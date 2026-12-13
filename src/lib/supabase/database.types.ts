
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attendance": {
                  Row: {
                    "children": number,"created_at": string,"first_timers": number,"held_on": string,"id": string,"men": number,"notes": string | null,"recorded_by": string | null,"service_name": string,"total": number | null,"updated_at": string,"women": number
                  }
                  ComputedFields: never
                  Insert: {
                    "children"?: number,"created_at"?: string,"first_timers"?: number,"held_on"?: string,"id"?: string,"men"?: number,"notes"?: string | null,"recorded_by"?: string | null,"service_name"?: string,"total"?: never,"updated_at"?: string,"women"?: number
                  }
                  Update: {
                    "children"?: number,"created_at"?: string,"first_timers"?: number,"held_on"?: string,"id"?: string,"men"?: number,"notes"?: string | null,"recorded_by"?: string | null,"service_name"?: string,"total"?: never,"updated_at"?: string,"women"?: number
                  }
                  Relationships: [
                    
                  ]
                },"church_settings": {
                  Row: {
                    "church_name": string,"currency": string,"id": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "church_name"?: string,"currency"?: string,"id"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "church_name"?: string,"currency"?: string,"id"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"category_id": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["finance_kind"],"notes": string | null,"payee": string | null,"payment_method": Database["public"]['Enums']["payment_method"],"recorded_by": string | null,"reference": string | null,"spent_on": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category_id": string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["finance_kind"],"notes"?: string | null,"payee"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"],"recorded_by"?: string | null,"reference"?: string | null,"spent_on"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"category_id"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["finance_kind"],"notes"?: string | null,"payee"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"],"recorded_by"?: string | null,"reference"?: string | null,"spent_on"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_category_id_kind_fkey"
      columns: ["category_id","kind"]
isOneToOne: false
      referencedRelation: "finance_categories"
      referencedColumns: ["id","kind"]
    }
                  ]
                },"finance_categories": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"kind": Database["public"]['Enums']["finance_kind"],"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"kind": Database["public"]['Enums']["finance_kind"],"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"kind"?: Database["public"]['Enums']["finance_kind"],"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"incomes": {
                  Row: {
                    "amount": number,"category_id": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["finance_kind"],"member_id": string | null,"notes": string | null,"payment_method": Database["public"]['Enums']["payment_method"],"received_on": string,"recorded_by": string | null,"reference": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category_id": string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["finance_kind"],"member_id"?: string | null,"notes"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"],"received_on"?: string,"recorded_by"?: string | null,"reference"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"category_id"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["finance_kind"],"member_id"?: string | null,"notes"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"],"received_on"?: string,"recorded_by"?: string | null,"reference"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "incomes_category_id_kind_fkey"
      columns: ["category_id","kind"]
isOneToOne: false
      referencedRelation: "finance_categories"
      referencedColumns: ["id","kind"]
    },{
      foreignKeyName: "incomes_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "address": string | null,"created_at": string,"created_by": string | null,"date_of_birth": string | null,"email": string | null,"first_name": string,"id": string,"joined_on": string | null,"last_name": string,"notes": string | null,"phone": string | null,"status": Database["public"]['Enums']["membership_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth"?: string | null,"email"?: string | null,"first_name": string,"id"?: string,"joined_on"?: string | null,"last_name": string,"notes"?: string | null,"phone"?: string | null,"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth"?: string | null,"email"?: string | null,"first_name"?: string,"id"?: string,"joined_on"?: string | null,"last_name"?: string,"notes"?: string | null,"phone"?: string | null,"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff": {
                  Row: {
                    "created_at": string,"display_name": string | null,"role": Database["public"]['Enums']["staff_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"role"?: Database["public"]['Enums']["staff_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"role"?: Database["public"]['Enums']["staff_role"],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_staff_by_email":
{ Args: { "p_display_name"?: string,"p_email": string,"p_role": Database["public"]['Enums']["staff_role"] }; Returns: string
                           },
"finance_category_totals":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "category": string,"entries": number,"kind": Database["public"]['Enums']["finance_kind"],"total": number
            }[]
                           },
"finance_monthly_totals":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "expense": number,"income": number,"month": string
            }[]
                           },
"list_staff":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"display_name": string,"email": string,"last_sign_in_at": string,"role": Database["public"]['Enums']["staff_role"],"user_id": string
            }[]
                           }
          }
          Enums: {
            "finance_kind": "income"|"expense","membership_status": "visitor"|"regular_attender"|"member"|"inactive","payment_method": "cash"|"mobile_money"|"bank_transfer"|"cheque"|"card"|"other","staff_role": "admin"|"staff"|"treasurer"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "finance_kind": ["income", "expense"],"membership_status": ["visitor", "regular_attender", "member", "inactive"],"payment_method": ["cash", "mobile_money", "bank_transfer", "cheque", "card", "other"],"staff_role": ["admin", "staff", "treasurer"]
          }
        }
} as const
