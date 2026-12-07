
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
            "activity_events": {
                  Row: {
                    "created_at": string,"from_status": Database["public"]['Enums']["outreach_status"] | null,"id": number,"meta": NonNullable<Json>,"outreach_id": string | null,"to_status": Database["public"]['Enums']["outreach_status"] | null,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"from_status"?: Database["public"]['Enums']["outreach_status"] | null,"id"?: never,"meta"?: NonNullable<Json>,"outreach_id"?: string | null,"to_status"?: Database["public"]['Enums']["outreach_status"] | null,"type": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"from_status"?: Database["public"]['Enums']["outreach_status"] | null,"id"?: never,"meta"?: NonNullable<Json>,"outreach_id"?: string | null,"to_status"?: Database["public"]['Enums']["outreach_status"] | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_events_outreach_id_fkey"
      columns: ["outreach_id"]
isOneToOne: false
      referencedRelation: "outreach"
      referencedColumns: ["id"]
    }
                  ]
                },"email_drafts": {
                  Row: {
                    "body": string,"created_at": string,"facts_used": NonNullable<Json>,"generator": string,"id": string,"match_snapshot": Json | null,"outreach_id": string,"subject": string,"updated_at": string,"user_id": string,"version": number,"word_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"facts_used"?: NonNullable<Json>,"generator": string,"id"?: string,"match_snapshot"?: Json | null,"outreach_id": string,"subject": string,"updated_at"?: string,"user_id"?: string,"version"?: number,"word_count": number
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"facts_used"?: NonNullable<Json>,"generator"?: string,"id"?: string,"match_snapshot"?: Json | null,"outreach_id"?: string,"subject"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number,"word_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_drafts_outreach_id_fkey"
      columns: ["outreach_id"]
isOneToOne: false
      referencedRelation: "outreach"
      referencedColumns: ["id"]
    }
                  ]
                },"email_sends": {
                  Row: {
                    "created_at": string,"draft_id": string,"error": string | null,"id": string,"mode": Database["public"]['Enums']["send_mode"],"provider": string | null,"provider_message_id": string | null,"recipient": string | null,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"draft_id": string,"error"?: string | null,"id"?: string,"mode": Database["public"]['Enums']["send_mode"],"provider"?: string | null,"provider_message_id"?: string | null,"recipient"?: string | null,"status": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"draft_id"?: string,"error"?: string | null,"id"?: string,"mode"?: Database["public"]['Enums']["send_mode"],"provider"?: string | null,"provider_message_id"?: string | null,"recipient"?: string | null,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_sends_draft_id_fkey"
      columns: ["draft_id"]
isOneToOne: false
      referencedRelation: "email_drafts"
      referencedColumns: ["id"]
    }
                  ]
                },"founders": {
                  Row: {
                    "background": NonNullable<Json>,"bio": string | null,"contact_checked_at": string | null,"contact_sources_checked": (string)[],"created_at": string,"designation": string,"email_source_url": string | null,"email_status": Database["public"]['Enums']["email_status"],"evidence": NonNullable<Json>,"full_name": string,"id": string,"interests": (string)[],"last_verified_at": string | null,"linkedin_source_url": string | null,"linkedin_url": string | null,"public_email": string | null,"record_type": Database["public"]['Enums']["record_type"],"source_urls": (string)[],"startup_id": string,"updated_at": string,"website_source_url": string | null,"website_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "background"?: NonNullable<Json>,"bio"?: string | null,"contact_checked_at"?: string | null,"contact_sources_checked"?: (string)[],"created_at"?: string,"designation": string,"email_source_url"?: string | null,"email_status"?: Database["public"]['Enums']["email_status"],"evidence"?: NonNullable<Json>,"full_name": string,"id"?: string,"interests"?: (string)[],"last_verified_at"?: string | null,"linkedin_source_url"?: string | null,"linkedin_url"?: string | null,"public_email"?: string | null,"record_type": Database["public"]['Enums']["record_type"],"source_urls": (string)[],"startup_id": string,"updated_at"?: string,"website_source_url"?: string | null,"website_url"?: string | null
                  }
                  Update: {
                    "background"?: NonNullable<Json>,"bio"?: string | null,"contact_checked_at"?: string | null,"contact_sources_checked"?: (string)[],"created_at"?: string,"designation"?: string,"email_source_url"?: string | null,"email_status"?: Database["public"]['Enums']["email_status"],"evidence"?: NonNullable<Json>,"full_name"?: string,"id"?: string,"interests"?: (string)[],"last_verified_at"?: string | null,"linkedin_source_url"?: string | null,"linkedin_url"?: string | null,"public_email"?: string | null,"record_type"?: Database["public"]['Enums']["record_type"],"source_urls"?: (string)[],"startup_id"?: string,"updated_at"?: string,"website_source_url"?: string | null,"website_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "founders_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "algorithm_version": string,"components": NonNullable<Json>,"computed_at": string,"confidence": string,"coverage": number,"founder_id": string | null,"id": string,"input_hash": string,"missing": NonNullable<Json>,"reasons": NonNullable<Json>,"score": number,"startup_id": string,"user_id": string,"weights": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "algorithm_version": string,"components": NonNullable<Json>,"computed_at"?: string,"confidence": string,"coverage": number,"founder_id"?: string | null,"id"?: string,"input_hash": string,"missing"?: NonNullable<Json>,"reasons"?: NonNullable<Json>,"score": number,"startup_id": string,"user_id"?: string,"weights": NonNullable<Json>
                  }
                  Update: {
                    "algorithm_version"?: string,"components"?: NonNullable<Json>,"computed_at"?: string,"confidence"?: string,"coverage"?: number,"founder_id"?: string | null,"id"?: string,"input_hash"?: string,"missing"?: NonNullable<Json>,"reasons"?: NonNullable<Json>,"score"?: number,"startup_id"?: string,"user_id"?: string,"weights"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_founder_id_fkey"
      columns: ["founder_id"]
isOneToOne: false
      referencedRelation: "founders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                },"outreach": {
                  Row: {
                    "created_at": string,"follow_up_at": string | null,"founder_id": string,"id": string,"notes": string | null,"replied_at": string | null,"sent_at": string | null,"sent_via": Database["public"]['Enums']["send_mode"] | null,"status": Database["public"]['Enums']["outreach_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"follow_up_at"?: string | null,"founder_id": string,"id"?: string,"notes"?: string | null,"replied_at"?: string | null,"sent_at"?: string | null,"sent_via"?: Database["public"]['Enums']["send_mode"] | null,"status"?: Database["public"]['Enums']["outreach_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"follow_up_at"?: string | null,"founder_id"?: string,"id"?: string,"notes"?: string | null,"replied_at"?: string | null,"sent_at"?: string | null,"sent_via"?: Database["public"]['Enums']["send_mode"] | null,"status"?: Database["public"]['Enums']["outreach_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outreach_founder_id_fkey"
      columns: ["founder_id"]
isOneToOne: false
      referencedRelation: "founders"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "achievements": (string)[],"created_at": string,"education": NonNullable<Json>,"experience": NonNullable<Json>,"field_sources": NonNullable<Json>,"full_name": string | null,"github_url": string | null,"headline": string | null,"id": string,"interests": (string)[],"is_demo": boolean,"linkedin_url": string | null,"location": string | null,"onboarding_completed_at": string | null,"onboarding_step": number,"portfolio_url": string | null,"preferred_company_sizes": (Database["public"]['Enums']["size_band"])[],"preferred_industries": (string)[],"preferred_locations": (string)[],"preferred_stages": (Database["public"]['Enums']["startup_stage"])[],"projects": NonNullable<Json>,"resume_applied_at": string | null,"resume_filename": string | null,"resume_parsed": Json | null,"resume_parsed_at": string | null,"resume_path": string | null,"resume_text": string | null,"resume_uploaded_at": string | null,"skills": (string)[],"target_roles": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "achievements"?: (string)[],"created_at"?: string,"education"?: NonNullable<Json>,"experience"?: NonNullable<Json>,"field_sources"?: NonNullable<Json>,"full_name"?: string | null,"github_url"?: string | null,"headline"?: string | null,"id": string,"interests"?: (string)[],"is_demo"?: boolean,"linkedin_url"?: string | null,"location"?: string | null,"onboarding_completed_at"?: string | null,"onboarding_step"?: number,"portfolio_url"?: string | null,"preferred_company_sizes"?: (Database["public"]['Enums']["size_band"])[],"preferred_industries"?: (string)[],"preferred_locations"?: (string)[],"preferred_stages"?: (Database["public"]['Enums']["startup_stage"])[],"projects"?: NonNullable<Json>,"resume_applied_at"?: string | null,"resume_filename"?: string | null,"resume_parsed"?: Json | null,"resume_parsed_at"?: string | null,"resume_path"?: string | null,"resume_text"?: string | null,"resume_uploaded_at"?: string | null,"skills"?: (string)[],"target_roles"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "achievements"?: (string)[],"created_at"?: string,"education"?: NonNullable<Json>,"experience"?: NonNullable<Json>,"field_sources"?: NonNullable<Json>,"full_name"?: string | null,"github_url"?: string | null,"headline"?: string | null,"id"?: string,"interests"?: (string)[],"is_demo"?: boolean,"linkedin_url"?: string | null,"location"?: string | null,"onboarding_completed_at"?: string | null,"onboarding_step"?: number,"portfolio_url"?: string | null,"preferred_company_sizes"?: (Database["public"]['Enums']["size_band"])[],"preferred_industries"?: (string)[],"preferred_locations"?: (string)[],"preferred_stages"?: (Database["public"]['Enums']["startup_stage"])[],"projects"?: NonNullable<Json>,"resume_applied_at"?: string | null,"resume_filename"?: string | null,"resume_parsed"?: Json | null,"resume_parsed_at"?: string | null,"resume_path"?: string | null,"resume_text"?: string | null,"resume_uploaded_at"?: string | null,"skills"?: (string)[],"target_roles"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"startups": {
                  Row: {
                    "created_at": string,"description": string,"domain": string,"evidence": NonNullable<Json>,"founded_year": number | null,"hq_city": string | null,"id": string,"industry": string,"last_verified_at": string | null,"legal_name": string | null,"name": string,"record_type": Database["public"]['Enums']["record_type"],"size_band": Database["public"]['Enums']["size_band"] | null,"slug": string,"source_url": string,"stage": Database["public"]['Enums']["startup_stage"] | null,"tags": (string)[],"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"domain": string,"evidence"?: NonNullable<Json>,"founded_year"?: number | null,"hq_city"?: string | null,"id"?: string,"industry": string,"last_verified_at"?: string | null,"legal_name"?: string | null,"name": string,"record_type": Database["public"]['Enums']["record_type"],"size_band"?: Database["public"]['Enums']["size_band"] | null,"slug": string,"source_url": string,"stage"?: Database["public"]['Enums']["startup_stage"] | null,"tags"?: (string)[],"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"domain"?: string,"evidence"?: NonNullable<Json>,"founded_year"?: number | null,"hq_city"?: string | null,"id"?: string,"industry"?: string,"last_verified_at"?: string | null,"legal_name"?: string | null,"name"?: string,"record_type"?: Database["public"]['Enums']["record_type"],"size_band"?: Database["public"]['Enums']["size_band"] | null,"slug"?: string,"source_url"?: string,"stage"?: Database["public"]['Enums']["startup_stage"] | null,"tags"?: (string)[],"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            "email_status": "unknown"|"verified_public"|"unverified"|"not_available","outreach_status": "discovered"|"shortlisted"|"draft"|"ready_to_send"|"sent"|"replied"|"follow_up"|"closed","record_type": "verified"|"unverified"|"sample","send_mode": "test_to_self"|"simulated"|"manual_external","size_band": "1-10"|"11-50"|"51-200"|"201-1000"|"1000+","startup_stage": "idea"|"pre_seed"|"seed"|"series_a"|"series_b"|"series_c_plus"|"public"|"bootstrapped"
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
            "email_status": ["unknown", "verified_public", "unverified", "not_available"],"outreach_status": ["discovered", "shortlisted", "draft", "ready_to_send", "sent", "replied", "follow_up", "closed"],"record_type": ["verified", "unverified", "sample"],"send_mode": ["test_to_self", "simulated", "manual_external"],"size_band": ["1-10", "11-50", "51-200", "201-1000", "1000+"],"startup_stage": ["idea", "pre_seed", "seed", "series_a", "series_b", "series_c_plus", "public", "bootstrapped"]
          }
        }
} as const
