import { supabase } from "./supabase";

export type KaraCloudState = {
  xp: number;
  coins: number;
  done: string[];
  decor: string[];
  entries: Array<{ id: number; mood: string; text: string; date: string }>;
  roomPlacements?: Array<{ itemId: string; slot: string }>;
  auntieLetters?: Array<{ id:number; title:string; body:string; date:string }>;
  grandTreasureClaimed?: boolean;
  soundEnabled?: boolean;
};

export async function loadKaraCloudState(): Promise<KaraCloudState | null> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const { data, error } = await supabase
    .from("kara_app_state")
    .select("state")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  return (data?.state as KaraCloudState | undefined) ?? null;
}

export async function saveKaraCloudState(state: KaraCloudState): Promise<void> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return;

  const { error } = await supabase.from("kara_app_state").upsert({
    user_id: user.id,
    state,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) throw error;
}
