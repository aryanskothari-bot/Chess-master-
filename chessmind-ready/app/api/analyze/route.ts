import { NextResponse } from "next/server";
import { cleanReview, fallbackReview, parseJsonText } from "@/lib/gemini";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const fenBefore = typeof body.fenBefore === "string" ? body.fenBefore.slice(0, 120) : "";
    const fenAfter = typeof body.fenAfter === "string" ? body.fenAfter.slice(0, 120) : "";
    const moveSan = typeof body.moveSan === "string" ? body.moveSan.slice(0, 30) : "";
    const pgn = typeof body.pgn === "string" ? body.pgn.slice(0, 12000) : "";
    if (!fenBefore || !fenAfter || !moveSan) return NextResponse.json({ error:"Invalid chess position." }, { status:400 });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ ...fallbackReview, summary:"Gemini is not configured. Add GEMINI_API_KEY to the deployment environment." });
    const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";

    const prompt = `You are a rigorous chess coach. Analyse only the player's latest move. Do not invent board facts.
FEN before: ${fenBefore}
Move: ${moveSan}
FEN after: ${fenAfter}
PGN: ${pgn}
Return practical JSON. Classify as brilliant, great, best, good, inaccuracy, mistake, or blunder. Candidate moves must be plausible SAN; return [] if uncertain. Skill impact numbers must be between -3 and 3. Focus on tactical safety, calculation, opening principles, positional planning, endgame technique and king safety.`;
    const schema = { type:"OBJECT", properties:{ classification:{type:"STRING",enum:["brilliant","great","best","good","inaccuracy","mistake","blunder"]}, summary:{type:"STRING"}, whatYouDidWell:{type:"STRING"}, whatWentWrong:{type:"STRING"}, betterPlan:{type:"STRING"}, candidateMoves:{type:"ARRAY",items:{type:"STRING"}}, principle:{type:"STRING"}, tags:{type:"ARRAY",items:{type:"STRING"}}, skillImpact:{type:"OBJECT",properties:{opening:{type:"NUMBER"},tactics:{type:"NUMBER"},strategy:{type:"NUMBER"},endgame:{type:"NUMBER"},calculation:{type:"NUMBER"},kingSafety:{type:"NUMBER"}}}}, required:["classification","summary","whatYouDidWell","whatWentWrong","betterPlan","candidateMoves","principle","tags","skillImpact"] };

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method:"POST",
      headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",responseSchema:schema,temperature:0.2,maxOutputTokens:1300}}),
      signal:AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      const message = (await response.text()).slice(0,300);
      console.error("Gemini analyze failed", response.status, message);
      return NextResponse.json({ ...fallbackReview, summary:`Gemini coaching is temporarily unavailable (${response.status}).` });
    }
    const data = await response.json() as { candidates?: Array<{content?:{parts?:Array<{text?:string}>}}> };
    const parsed = parseJsonText<unknown>(data.candidates?.[0]?.content?.parts?.[0]?.text);
    return NextResponse.json(cleanReview(parsed));
  } catch (error) {
    console.error("Analyze route error", error);
    return NextResponse.json(fallbackReview);
  }
}
