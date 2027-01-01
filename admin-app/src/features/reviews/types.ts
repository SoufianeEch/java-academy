/** GET /api/admin/reviews */
export type Review = {
  id: string;
  created_at: string;
  rating: number;
  course: string;
  category: string;
  module: string;
  email: string;
  author: string;
  user_type: string;
  ip_hash: string;
  message: string;
  page_url: string;
  blockedEmail: boolean;
  blockedIp: boolean;
};
export type ReviewsResponse = { ok: boolean; count: number; reviews: Review[] };
