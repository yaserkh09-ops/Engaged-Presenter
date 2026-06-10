export type Session = {
  id: string;
  title: string;
  is_live: boolean;
  created_at: string;
};

export type Question = {
  id: string;
  session_id: string;
  body: string;
  author_name: string | null;
  created_at: string;
};
