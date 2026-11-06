import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Supabase 免費方案閒置約 7 天會自動暫停專案，
// 由 Vercel Cron 定期呼叫此端點，執行一次輕量的資料庫查詢以維持活躍。
export async function GET(request: Request) {
  // 僅允許 Vercel Cron 呼叫（Vercel 會自動帶上 Authorization: Bearer <CRON_SECRET>）
  const authHeader = request.headers.get("authorization");
  if (
    !process.env.CRON_SECRET ||
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    // head: true 只回傳筆數，不傳輸資料
    const { error } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true });

    if (error) throw error;
  } catch (error) {
    console.error("[cron/keep-alive] Supabase 查詢失敗:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
