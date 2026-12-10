export type UserRole = "teacher" | "student";
export type AnnouncementPriority = "low" | "normal" | "high" | "urgent";
export type AssignmentStatus = "draft" | "published" | "archived";
export type SubmissionStatus = "submitted" | "late" | "graded" | "returned";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          avatar_url: string | null;
          grade_level: string | null;
          subject_specialty: string | null;
          bio: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          role?: UserRole;
          avatar_url?: string | null;
          grade_level?: string | null;
          subject_specialty?: string | null;
          bio?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          avatar_url?: string | null;
          grade_level?: string | null;
          subject_specialty?: string | null;
          bio?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      announcements: {
        Row: {
          id: string;
          teacher_id: string;
          title: string;
          body: string;
          subject: string;
          priority: AnnouncementPriority;
          is_pinned: boolean;
          published_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          teacher_id: string;
          title: string;
          body: string;
          subject?: string;
          priority?: AnnouncementPriority;
          is_pinned?: boolean;
          published_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          body?: string;
          subject?: string;
          priority?: AnnouncementPriority;
          is_pinned?: boolean;
          published_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "announcements_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      assignments: {
        Row: {
          id: string;
          teacher_id: string;
          title: string;
          subject: string;
          description: string;
          due_date: string;
          max_score: number;
          attachment_path: string | null;
          status: AssignmentStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          teacher_id: string;
          title: string;
          subject: string;
          description?: string;
          due_date: string;
          max_score?: number;
          attachment_path?: string | null;
          status?: AssignmentStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          subject?: string;
          description?: string;
          due_date?: string;
          max_score?: number;
          attachment_path?: string | null;
          status?: AssignmentStatus;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignments_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          id: string;
          assignment_id: string;
          student_id: string;
          content: string;
          file_path: string | null;
          file_name: string | null;
          file_size_bytes: number | null;
          file_mime_type: string | null;
          status: SubmissionStatus;
          score: number | null;
          grade: string | null;
          feedback: string | null;
          graded_by: string | null;
          graded_at: string | null;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          student_id: string;
          content?: string;
          file_path?: string | null;
          file_name?: string | null;
          file_size_bytes?: number | null;
          file_mime_type?: string | null;
          status?: "submitted" | "late";
          submitted_at?: string;
          updated_at?: string;
        };
        Update: {
          content?: string;
          file_path?: string | null;
          file_name?: string | null;
          file_size_bytes?: number | null;
          file_mime_type?: string | null;
          status?: SubmissionStatus;
          score?: number | null;
          grade?: string | null;
          feedback?: string | null;
          graded_by?: string | null;
          graded_at?: string | null;
          submitted_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_graded_by_fkey";
            columns: ["graded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          sender_id: string;
          recipient_id: string;
          assignment_id: string | null;
          subject: string;
          body: string;
          is_read: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          sender_id: string;
          recipient_id: string;
          assignment_id?: string | null;
          subject?: string;
          body: string;
          is_read?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
          read_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      is_teacher: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_student: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_teacher_student_pair: {
        Args: { user_a: string; user_b: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export type Announcement = Database["public"]["Tables"]["announcements"]["Row"];
export type AnnouncementInsert = Database["public"]["Tables"]["announcements"]["Insert"];
export type AnnouncementUpdate = Database["public"]["Tables"]["announcements"]["Update"];

export type Assignment = Database["public"]["Tables"]["assignments"]["Row"];
export type AssignmentInsert = Database["public"]["Tables"]["assignments"]["Insert"];
export type AssignmentUpdate = Database["public"]["Tables"]["assignments"]["Update"];

export type Submission = Database["public"]["Tables"]["submissions"]["Row"];
export type SubmissionInsert = Database["public"]["Tables"]["submissions"]["Insert"];
export type SubmissionUpdate = Database["public"]["Tables"]["submissions"]["Update"];

export type Message = Database["public"]["Tables"]["messages"]["Row"];
export type MessageInsert = Database["public"]["Tables"]["messages"]["Insert"];
