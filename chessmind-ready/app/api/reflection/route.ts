import { NextResponse } from "next/server";
import { parseJsonText } from "@/lib/gemini";

export const runtime = "nodejs";
const fallback = { summary:"Your local profile is ready. Connect Gemini to generate a deeper seven-day plan.", priorities:[], plan:[] };

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const payload = JSON.stringify(body).slice(0, 30000);
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json(fallback);
    const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";
    const schema={type:"OBJECT",properties:{summary:{type:"STRING"},priorities:{type:"ARRAY",items:{type:"OBJECT",properties:{title:{type:"STRING"},reason:{type:"STRING"},metric:{type:"STRING"}},required:["title","reason","metric"]}},plan:{type:"ARRAY",items:{type:"OBJECT",properties:{day:{type:"STRING"},task:{type:"STRING"},minutes:{type:"NUMBER"},goal:{type:"STRING"}},required:["day","task","minutes","goal"]}}},required:["summary","priorities","plan"]};
    const prompt=`Act as a professional chess development coach. Use only the supplied profile. Distinguish knowledge gaps (academy scores) from execution errors (match reviews). Return 3 priorities and exactly 7 plan days. Keep each task concrete and between 15 and 45 minutes. Data: ${payload}`;
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",responseSchema:schema,temperature:.25,maxOutputTokens:1800}}),signal:AbortSignal.timeout(25000)});
    if(!response.ok){console.error("Gemini reflection failed",response.status,(await response.text()).slice(0,300));return NextResponse.json(fallback)}
    const json=await response.json() as {candidates?:Array<{content?:{parts?:Array<{text?:string}>}}>};
    const parsed=parseJsonText<Record<string,unknown>>(json.candidates?.[0]?.content?.parts?.[0]?.text);
    if(!parsed)return NextResponse.json(fallback);
    return NextResponse.json(parsed);
  } catch(error){console.error("Reflection route error",error);return NextResponse.json(fallback)}
}
