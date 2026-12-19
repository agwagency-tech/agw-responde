// Generado desde Supabase (generate_typescript_types). No editar a mano:
// regenerar tras cada migración.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      agw_admins: {
        Row: {
          creado_en: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          user_id: string
        }
        Update: {
          creado_en?: string
          user_id?: string
        }
        Relationships: []
      }
      avisos_consumo: {
        Row: {
          empresa_id: string
          enviado_en: string
          mes: string
          minutos_usados: number
          umbral: number
        }
        ComputedFields: never
        Insert: {
          empresa_id: string
          enviado_en?: string
          mes: string
          minutos_usados: number
          umbral: number
        }
        Update: {
          empresa_id?: string
          enviado_en?: string
          mes?: string
          minutos_usados?: number
          umbral?: number
        }
        Relationships: [
          {
            foreignKeyName: "avisos_consumo_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "consumo_mensual"
            referencedColumns: ["empresa_id"]
          },
          {
            foreignKeyName: "avisos_consumo_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      citas: {
        Row: {
          cita_externa_id: string
          creado_en: string
          empresa_id: string
          estado: Database["public"]["Enums"]["estado_cita"]
          fin: string
          id: string
          inicio: string
          lead_id: string | null
          llamada_id: string | null
          proveedor_call_id: string | null
          titulo: string | null
        }
        ComputedFields: never
        Insert: {
          cita_externa_id: string
          creado_en?: string
          empresa_id: string
          estado?: Database["public"]["Enums"]["estado_cita"]
          fin: string
          id?: string
          inicio: string
          lead_id?: string | null
          llamada_id?: string | null
          proveedor_call_id?: string | null
          titulo?: string | null
        }
        Update: {
          cita_externa_id?: string
          creado_en?: string
          empresa_id?: string
          estado?: Database["public"]["Enums"]["estado_cita"]
          fin?: string
          id?: string
          inicio?: string
          lead_id?: string | null
          llamada_id?: string | null
          proveedor_call_id?: string | null
          titulo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "citas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "consumo_mensual"
            referencedColumns: ["empresa_id"]
          },
          {
            foreignKeyName: "citas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citas_empresa_id_lead_id_fkey"
            columns: ["empresa_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["empresa_id", "id"]
          },
          {
            foreignKeyName: "citas_empresa_id_llamada_id_fkey"
            columns: ["empresa_id", "llamada_id"]
            isOneToOne: false
            referencedRelation: "llamadas"
            referencedColumns: ["empresa_id", "id"]
          },
        ]
      }
      empresas: {
        Row: {
          calcom_event_type_id: number | null
          ciclo_inicio: string
          creado_en: string
          horario: NonNullable<Json>
          id: string
          minutos_incluidos: number
          nombre: string
          plan: Database["public"]["Enums"]["plan_agw"]
          precio_exceso_eur: number
          sector: Database["public"]["Enums"]["sector"]
          telefono_desvio: string | null
          transcripcion_activa: boolean
          voice_agent_id: string | null
          zona_horaria: string
        }
        ComputedFields: never
        Insert: {
          calcom_event_type_id?: number | null
          ciclo_inicio?: string
          creado_en?: string
          horario?: NonNullable<Json>
          id?: string
          minutos_incluidos?: number
          nombre: string
          plan?: Database["public"]["Enums"]["plan_agw"]
          precio_exceso_eur?: number
          sector: Database["public"]["Enums"]["sector"]
          telefono_desvio?: string | null
          transcripcion_activa?: boolean
          voice_agent_id?: string | null
          zona_horaria?: string
        }
        Update: {
          calcom_event_type_id?: number | null
          ciclo_inicio?: string
          creado_en?: string
          horario?: NonNullable<Json>
          id?: string
          minutos_incluidos?: number
          nombre?: string
          plan?: Database["public"]["Enums"]["plan_agw"]
          precio_exceso_eur?: number
          sector?: Database["public"]["Enums"]["sector"]
          telefono_desvio?: string | null
          transcripcion_activa?: boolean
          voice_agent_id?: string | null
          zona_horaria?: string
        }
        Relationships: []
      }
      eventos_webhook: {
        Row: {
          empresa_id: string | null
          error: string | null
          evento_id: string
          id: string
          payload: NonNullable<Json>
          procesado_en: string | null
          proveedor: string
          recibido_en: string
        }
        ComputedFields: never
        Insert: {
          empresa_id?: string | null
          error?: string | null
          evento_id: string
          id?: string
          payload: NonNullable<Json>
          procesado_en?: string | null
          proveedor: string
          recibido_en?: string
        }
        Update: {
          empresa_id?: string | null
          error?: string | null
          evento_id?: string
          id?: string
          payload?: NonNullable<Json>
          procesado_en?: string | null
          proveedor?: string
          recibido_en?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_webhook_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "consumo_mensual"
            referencedColumns: ["empresa_id"]
          },
          {
            foreignKeyName: "eventos_webhook_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      integraciones_calcom: {
        Row: {
          comprobado_en: string
          empresa_id: string
          estado: string
          secreto_id: string
          ultimo_error: string | null
        }
        ComputedFields: never
        Insert: {
          comprobado_en?: string
          empresa_id: string
          estado: string
          secreto_id: string
          ultimo_error?: string | null
        }
        Update: {
          comprobado_en?: string
          empresa_id?: string
          estado?: string
          secreto_id?: string
          ultimo_error?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integraciones_calcom_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          creado_en: string
          datos: NonNullable<Json>
          empresa_id: string
          id: string
          llamada_id: string | null
          motivo: string | null
          nombre: string | null
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          datos?: NonNullable<Json>
          empresa_id: string
          id?: string
          llamada_id?: string | null
          motivo?: string | null
          nombre?: string | null
          telefono?: string | null
        }
        Update: {
          creado_en?: string
          datos?: NonNullable<Json>
          empresa_id?: string
          id?: string
          llamada_id?: string | null
          motivo?: string | null
          nombre?: string | null
          telefono?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "consumo_mensual"
            referencedColumns: ["empresa_id"]
          },
          {
            foreignKeyName: "leads_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_empresa_id_llamada_id_fkey"
            columns: ["empresa_id", "llamada_id"]
            isOneToOne: false
            referencedRelation: "llamadas"
            referencedColumns: ["empresa_id", "id"]
          },
        ]
      }
      llamadas: {
        Row: {
          creado_en: string
          duracion_facturable_s: number
          duracion_s: number
          empresa_id: string
          fuera_de_horario: boolean
          id: string
          idioma: string | null
          inicio: string
          motivo_desvio: Database["public"]["Enums"]["motivo_desvio"]
          proveedor: string
          proveedor_call_id: string
          recuperada: boolean | null
          resultado: Database["public"]["Enums"]["resultado_llamada"]
          resumen: string | null
          telefono_llamante: string | null
          transcripcion: string | null
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          duracion_facturable_s?: number
          duracion_s?: number
          empresa_id: string
          fuera_de_horario?: boolean
          id?: string
          idioma?: string | null
          inicio: string
          motivo_desvio?: Database["public"]["Enums"]["motivo_desvio"]
          proveedor?: string
          proveedor_call_id: string
          recuperada?: never
          resultado: Database["public"]["Enums"]["resultado_llamada"]
          resumen?: string | null
          telefono_llamante?: string | null
          transcripcion?: string | null
        }
        Update: {
          creado_en?: string
          duracion_facturable_s?: number
          duracion_s?: number
          empresa_id?: string
          fuera_de_horario?: boolean
          id?: string
          idioma?: string | null
          inicio?: string
          motivo_desvio?: Database["public"]["Enums"]["motivo_desvio"]
          proveedor?: string
          proveedor_call_id?: string
          recuperada?: never
          resultado?: Database["public"]["Enums"]["resultado_llamada"]
          resumen?: string | null
          telefono_llamante?: string | null
          transcripcion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "llamadas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "consumo_mensual"
            referencedColumns: ["empresa_id"]
          },
          {
            foreignKeyName: "llamadas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios_empresa: {
        Row: {
          creado_en: string
          empresa_id: string
          rol: Database["public"]["Enums"]["rol_empresa"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          empresa_id: string
          rol?: Database["public"]["Enums"]["rol_empresa"]
          user_id: string
        }
        Update: {
          creado_en?: string
          empresa_id?: string
          rol?: Database["public"]["Enums"]["rol_empresa"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_empresa_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "consumo_mensual"
            referencedColumns: ["empresa_id"]
          },
          {
            foreignKeyName: "usuarios_empresa_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      consumo_mensual: {
        Row: {
          citas: number | null
          empresa_id: string | null
          importe_exceso_eur: number | null
          leads: number | null
          llamadas: number | null
          mes: string | null
          minutos_exceso: number | null
          minutos_incluidos: number | null
          minutos_usados: number | null
          recuperadas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      calcom_guardar_clave: {
        Args: { p_clave: string; p_empresa: string }
        Returns: undefined
      }
      calcom_leer_clave: { Args: { p_empresa: string }; Returns: string }
    }
    Enums: {
      estado_cita: "confirmada" | "reprogramada" | "cancelada" | "completada"
      motivo_desvio: "fuera_horario" | "sin_contestar" | "desconocido"
      plan_agw: "starter" | "growth" | "business"
      resultado_llamada: "lead" | "cita" | "info" | "transferida" | "colgada"
      rol_empresa: "owner" | "staff"
      sector: "inmobiliaria" | "fisio" | "taller"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  T extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]),
> = (DefaultSchema["Tables"] & DefaultSchema["Views"])[T] extends { Row: infer R } ? R : never

export type Enums<T extends keyof DefaultSchema["Enums"]> = DefaultSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {
      estado_cita: ["confirmada", "reprogramada", "cancelada", "completada"],
      motivo_desvio: ["fuera_horario", "sin_contestar", "desconocido"],
      plan_agw: ["starter", "growth", "business"],
      resultado_llamada: ["lead", "cita", "info", "transferida", "colgada"],
      rol_empresa: ["owner", "staff"],
      sector: ["inmobiliaria", "fisio", "taller"],
    },
  },
} as const
