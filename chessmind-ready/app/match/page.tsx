"use client";

import { Chess, type Move, type Square } from "chess.js";
import { Bot, Lightbulb, RotateCcw, Save, Swords, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { saveGame } from "@/lib/storage";
import type { GameRecord, MoveReview } from "@/lib/types";

const glyphs:Record<string,string>={wp:"♙",wn:"♘",wb:"♗",wr:"♖",wq:"♕",wk:"♔",bp:"♟",bn:"♞",bb:"♝",br:"♜",bq:"♛",bk:"♚"};
const values:Record<string,number>={p:100,n:320,b:330,r:500,q:900,k:20000};
const placeholder:MoveReview={classification:"good",summary:"Gemini is analysing your decision…",whatYouDidWell:"",whatWentWrong:"",betterPlan:"",candidateMoves:[],principle:"",tags:[],skillImpact:{}};

function evaluate(game:Chess){if(game.isCheckmate())return game.turn()==="w"?-999999:999999;let score=0;for(const row of game.board())for(const p of row)if(p)score+=(p.color==="w"?1:-1)*values[p.type];return score}
function priority(m:Move){return(m.captured?values[m.captured]-values[m.piece]/10:0)+(m.san.includes("#")?10000:0)+(m.san.includes("+")?90:0)+(["d4","e4","d5","e5"].includes(m.to)?20:0)}
function minimax(game:Chess,depth:number,alpha:number,beta:number,white:boolean):number{if(depth===0||game.isGameOver())return evaluate(game);const moves=game.moves({verbose:true});if(white){let best=-Infinity;for(const m of moves){game.move(m);best=Math.max(best,minimax(game,depth-1,alpha,beta,false));game.undo();alpha=Math.max(alpha,best);if(beta<=alpha)break}return best}let best=Infinity;for(const m of moves){game.move(m);best=Math.min(best,minimax(game,depth-1,alpha,beta,true));game.undo();beta=Math.min(beta,best);if(beta<=alpha)break}return best}

export default function MatchPage(){
  const gameRef=useRef(new Chess());
  const game=gameRef.current;
  const [version,setVersion]=useState(0);
  const [selected,setSelected]=useState<Square|null>(null);
  const [targets,setTargets]=useState<Move[]>([]);
  const [last,setLast]=useState<Move|null>(null);
  const [thinking,setThinking]=useState(false);
  const [reviews,setReviews]=useState<MoveReview[]>([]);
  const [tab,setTab]=useState<"coach"|"moves"|"report">("coach");
  const [difficulty,setDifficulty]=useState(2);
  const [saved,setSaved]=useState(false);
  const [whiteTime,setWhiteTime]=useState(600);
  const [blackTime,setBlackTime]=useState(600);
  const [promotion,setPromotion]=useState<{from:Square;to:Square}|null>(null);
  const history=game.history();

  useEffect(()=>{const id=window.setInterval(()=>{if(game.isGameOver()||game.history().length===0)return;if(game.turn()==="w")setWhiteTime(v=>Math.max(0,v-1));else setBlackTime(v=>Math.max(0,v-1))},1000);return()=>window.clearInterval(id)},[game,version]);
  const squares=useMemo(()=>{const out:Square[]=[];for(let r=8;r>=1;r--)for(const f of "abcdefgh")out.push(`${f}${r}` as Square);return out},[]);
  const format=(s:number)=>`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;

  function chooseSquare(square:Square){if(thinking||game.isGameOver()||game.turn()!=="w"||promotion)return;const piece=game.get(square);if(selected&&targets.some(m=>m.to===square)){const move=targets.find(m=>m.to===square);if(move?.flags.includes("p")){setPromotion({from:selected,to:square});return}void userMove({from:selected,to:square,promotion:"q"});return}if(piece?.color==="w"){setSelected(square);setTargets(game.moves({square,verbose:true}))}else{setSelected(null);setTargets([])}}

  async function userMove(spec:{from:Square;to:Square;promotion?:string}){const fenBefore=game.fen();let move:Move;try{move=game.move(spec)}catch{return}const fenAfter=game.fen();const index=reviews.length;setReviews(prev=>[...prev,placeholder]);setLast(move);setSelected(null);setTargets([]);setPromotion(null);setSaved(false);setVersion(v=>v+1);setThinking(!game.isGameOver());
    void fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fenBefore,fenAfter,moveSan:move.san,pgn:game.pgn(),playerColor:"white"})}).then(async r=>{if(!r.ok)throw new Error("analysis failed");return r.json() as Promise<MoveReview>}).then(review=>setReviews(prev=>prev.map((x,i)=>i===index?review:x))).catch(()=>setReviews(prev=>prev.map((x,i)=>i===index?{...placeholder,summary:"Move saved, but AI analysis could not be loaded."}:x)));
    if(!game.isGameOver())window.setTimeout(()=>aiMove(),300)
  }

  function aiMove(){const moves=game.moves({verbose:true});if(!moves.length){setThinking(false);setVersion(v=>v+1);return}let chosen=moves[0];if(difficulty===1&&Math.random()<.5)chosen=moves[Math.floor(Math.random()*moves.length)];else{let best=Infinity;const ordered=[...moves].sort((a,b)=>priority(b)-priority(a));const candidates=difficulty===2?ordered.slice(0,20):ordered;for(const m of candidates){game.move(m);const score=minimax(game,difficulty-1,-Infinity,Infinity,true);game.undo();if(score<best){best=score;chosen=m}}}setLast(game.move(chosen));setThinking(false);setVersion(v=>v+1)}

  function newGame(){game.reset();setSelected(null);setTargets([]);setLast(null);setThinking(false);setReviews([]);setSaved(false);setWhiteTime(600);setBlackTime(600);setPromotion(null);setVersion(v=>v+1)}
  function undo(){if(thinking||game.history().length<2)return;game.undo();game.undo();setReviews(v=>v.slice(0,-1));setSelected(null);setTargets([]);setLast(null);setSaved(false);setVersion(v=>v+1)}
  function hint(){const moves=game.moves({verbose:true});if(!moves.length)return;let best=moves[0],score=-Infinity;for(const m of moves){game.move(m);const s=evaluate(game);game.undo();if(s>score){score=s;best=m}}setReviews(v=>[...v,{classification:"best",summary:`Candidate move: ${best.san}. Calculate the opponent's strongest response before playing it.`,whatYouDidWell:"You paused to generate a candidate move.",whatWentWrong:"",betterPlan:"Compare at least two forcing candidates.",candidateMoves:[best.san],principle:"Checks, captures, threats.",tags:["calculation"],skillImpact:{calculation:1}}]);setTab("coach")}
  function save(){const bad=reviews.flatMap(r=>["inaccuracy","mistake","blunder"].includes(r.classification)?r.tags:[]);const penalty=reviews.reduce((n,r)=>n+(r.classification==="blunder"?12:r.classification==="mistake"?7:r.classification==="inaccuracy"?3:0),0);const record:GameRecord={id:crypto.randomUUID(),createdAt:new Date().toISOString(),result:game.isCheckmate()?(game.turn()==="w"?"0-1":"1-0"):game.isDraw()?"1/2-1/2":"unfinished",pgn:game.pgn(),moves:game.history(),reviews,accuracy:Math.max(20,100-penalty),mistakeTags:bad};saveGame(record);setSaved(true)}

  return <>
    <section className="hero"><div><div className="eyebrow">Match arena</div><h1>Play. Think. Evolve.</h1><p>You play White. Chess.js validates every move; Gemini studies your decisions and explains stronger plans without controlling the rules.</p></div><select className="button" value={difficulty} onChange={e=>setDifficulty(Number(e.target.value))}><option value={1}>Beginner AI</option><option value={2}>Intermediate AI</option><option value={3}>Strong AI</option></select></section>
    <div className="match-layout">
      <section className="board-panel">
        <div className="player-bar"><div className="player"><span className="avatar"><Bot size={20}/></span><div><b>Coach AI</b><div className="muted">Adaptive opponent</div></div></div><div className={game.turn()==="b"?"clock":"clock inactive"}>{format(blackTime)}</div></div>
        <div className="board-wrap"><div className="chessboard">{squares.map((sq,i)=>{const p=game.get(sq);const target=targets.find(m=>m.to===sq);const className=["square",((Math.floor(i/8)+i%8)%2===0?"light":"dark"),selected===sq?"selected":"",last&&(last.from===sq||last.to===sq)?"last":"",target?(p?"capture":"legal"):""].join(" ");return <button key={sq} className={className} onClick={()=>chooseSquare(sq)} aria-label={sq}>{p&&<span className="piece">{glyphs[p.color+p.type]}</span>}</button>})}</div>{promotion&&<div className="promotion"><div className="promotion-card"><b>Choose promotion</b><div>{(["q","r","b","n"] as const).map(piece=><button className="promotion-piece" key={piece} onClick={()=>void userMove({...promotion,promotion:piece})}>{glyphs[`w${piece}`]}</button>)}</div></div></div>}</div>
        <div className="player-bar"><div className="player"><span className="avatar"><User size={20}/></span><div><b>You</b><div className="muted">White · {game.inCheck()?"In check":"Ready"}</div></div></div><div className={game.turn()==="w"?"clock":"clock inactive"}>{format(whiteTime)}</div></div>
      </section>
      <aside className="card coach-panel">
        <div className="coach-head"><div><div className="eyebrow">Live intelligence</div><h2>{game.isGameOver()?"Game complete":thinking?"Coach is thinking…":"Your move"}</h2></div><Swords color="var(--lime)"/></div>
        <div className="tabs"><button className={tab==="coach"?"tab active":"tab"} onClick={()=>setTab("coach")}>Coach</button><button className={tab==="moves"?"tab active":"tab"} onClick={()=>setTab("moves")}>Moves</button><button className={tab==="report"?"tab active":"tab"} onClick={()=>setTab("report")}>Report</button></div>
        {tab==="coach"&&<div className="coach-feed">{reviews.length===0?<div className="coach-message"><div className="classification">Before move one</div>Control the centre, develop each minor piece, and castle. Before every move, scan checks, captures and threats.</div>:reviews.slice().reverse().map((r,i)=><div className="coach-message" key={`${r.summary}-${i}`}><div className={`classification ${r.classification}`}>{r.classification}</div><b>{r.summary}</b>{r.whatWentWrong&&<p className="muted">{r.whatWentWrong}</p>}{r.betterPlan&&<p><b>Better plan:</b> {r.betterPlan}</p>}{r.candidateMoves.length>0&&<div>{r.candidateMoves.map(x=><span className="tag" key={x}>{x}</span>)}</div>}</div>)}</div>}
        {tab==="moves"&&<div className="coach-feed move-table">{history.length===0?<p className="muted">No moves yet.</p>:Array.from({length:Math.ceil(history.length/2)},(_,i)=><div className="move-row" key={i}><span className="muted">{i+1}.</span><span>{history[i*2]||""}</span><span>{history[i*2+1]||""}</span></div>)}</div>}
        {tab==="report"&&<div className="coach-feed"><div className="coach-message"><div className="classification">Game snapshot</div><p>Moves: {history.length}</p><p>Reviewed decisions: {reviews.length}</p><p>Serious errors: {reviews.filter(r=>["mistake","blunder"].includes(r.classification)).length}</p><p className="muted">Save the game to update Self Reflection.</p></div></div>}
        <div className="match-actions"><button className="button" onClick={newGame}><RotateCcw size={17}/>New</button><button className="button" onClick={undo} disabled={thinking}><RotateCcw size={17}/>Undo</button><button className="button" onClick={hint}><Lightbulb size={17}/>Hint</button><button className="button primary" onClick={save}><Save size={17}/>{saved?"Saved":"Save"}</button></div>
      </aside>
    </div>
  </>
}
