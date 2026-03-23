import { useState, useEffect, useRef, useCallback } from "react";

// ─────────────────────────────────────────────────────────────────
//  GLOBAL CSS  (injected once)
// ─────────────────────────────────────────────────────────────────
const CSS = `
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body,#root{height:100%;font-family:'Segoe UI',system-ui,sans-serif;font-size:15px;background:#f4f7f5;color:#1a2e23}
:root{
  --g:#0a5c3a;--gm:#0d7a4e;--gl:#e6f5ee;--g2:#1a9b63;
  --am:#854F0B;--al:#FAEEDA;--am2:#EF9F27;
  --dark:#0d1f17;--dark2:#162d20;
  --bg:#f4f7f5;--surf:#fff;--surf2:#f8faf9;
  --txt:#1a2e23;--txt2:#4a6355;--txt3:#8aaa97;
  --bdr:#d4e6db;--bdr2:#b8d4c5;
  --info:#185FA5;--infol:#E6F1FB;
  --danger:#A32D2D;--dangerl:#FCEBEB;
  --r:10px;--rs:8px;
  --nav-h:56px;--bot-h:62px;
}
button{font-family:inherit;cursor:pointer}
input,textarea,select{font-family:inherit;outline:none}
input:focus,textarea:focus,select:focus{border-color:var(--g)!important}
.hide{display:none!important}
.scroll-y{overflow-y:auto;-webkit-overflow-scrolling:touch}
/* Mobile bottom nav safe area */
@supports(padding-bottom:env(safe-area-inset-bottom)){
  .bot-nav{padding-bottom:env(safe-area-inset-bottom)}
}
@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
.fade-in{animation:fadeIn .2s ease forwards}
/* Scrollbar thin */
::-webkit-scrollbar{width:4px;height:4px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--bdr2);border-radius:2px}
`;

// ─────────────────────────────────────────────────────────────────
//  SYLLABUS DATA
// ─────────────────────────────────────────────────────────────────
const SYLLABUS = {
  olevel:{
    label:"O-Level Mathematics",
    classes:{
      s1:{label:"Senior 1",summary:"S1 introduces real numbers, basic algebra, geometry angles, mensuration, and statistics fundamentals — the building blocks for all secondary mathematics.",
        topics:[
          {id:"s1t1",name:"Sets",icon:"⊂",periods:12,subtopics:["Definition & notation","Types of sets","Venn diagrams","Set operations","Practical problems"],res:{v:2,n:3,a:1}},
          {id:"s1t2",name:"Real Numbers",icon:"ℝ",periods:14,subtopics:["Integers & fractions","Decimals & percentages","Number line","Basic operations","Rounding"],res:{v:3,n:2,a:2}},
          {id:"s1t3",name:"Algebra Basics",icon:"α",periods:16,subtopics:["Algebraic expressions","Like terms","Simplification","Substitution","Simple equations"],res:{v:4,n:3,a:2}},
          {id:"s1t4",name:"Geometry — Angles",icon:"∠",periods:10,subtopics:["Types of angles","Angle properties","Parallel lines","Triangle angle sum","Bearings"],res:{v:2,n:2,a:1}},
          {id:"s1t5",name:"Mensuration 1",icon:"📐",periods:10,subtopics:["Perimeter","Area of polygons","Composite shapes","Units"],res:{v:2,n:2,a:1}},
          {id:"s1t6",name:"Statistics Intro",icon:"📊",periods:8,subtopics:["Data collection","Frequency tables","Bar graphs","Pie charts","Interpretation"],res:{v:2,n:1,a:1}},
        ]},
      s2:{label:"Senior 2",summary:"S2 develops algebraic fluency with simultaneous equations, explores geometric properties, and introduces transformations and probability.",
        topics:[
          {id:"s2t1",name:"Integers & Number Theory",icon:"ℤ",periods:10,subtopics:["Directed numbers","LCM & HCF","Prime factorisation","Indices intro","Number patterns"],res:{v:2,n:2,a:1}},
          {id:"s2t2",name:"Linear Equations & Inequalities",icon:"=",periods:14,subtopics:["Linear equations","Fractional equations","Inequalities","Word problems"],res:{v:3,n:3,a:2}},
          {id:"s2t3",name:"Simultaneous Equations",icon:"∥",periods:14,subtopics:["Elimination","Substitution","Graphical method","Word problems"],res:{v:4,n:3,a:2}},
          {id:"s2t4",name:"Polygons & Circles",icon:"○",periods:12,subtopics:["Quadrilateral properties","Circle parts","Arc & chord","Angles in circle"],res:{v:3,n:2,a:1}},
          {id:"s2t5",name:"Transformation Geometry",icon:"↔",periods:10,subtopics:["Reflection","Rotation","Translation","Enlargement","Combined transformations"],res:{v:2,n:2,a:1}},
          {id:"s2t6",name:"Statistics & Probability",icon:"🎲",periods:10,subtopics:["Mean, median, mode","Cumulative frequency","Basic probability","Sample space"],res:{v:2,n:2,a:1}},
        ]},
      s3:{label:"Senior 3",summary:"S3 is a pivotal year — quadratic equations, trigonometry, coordinate geometry, and 2D vectors are all tested in UCE examinations.",
        topics:[
          {id:"s3t1",name:"Quadratic Equations",icon:"x²",periods:16,subtopics:["Factorisation","Completing the square","Quadratic formula","Discriminant","Applications"],res:{v:4,n:4,a:3}},
          {id:"s3t2",name:"Linear-Quadratic Systems",icon:"∩",periods:8,subtopics:["Substitution method","Interpreting solutions","Graphical interpretation"],res:{v:2,n:2,a:1}},
          {id:"s3t3",name:"Trigonometry",icon:"sin",periods:16,subtopics:["Sin, cos, tan","SOH-CAH-TOA","Elevation & depression","Sine rule","Cosine rule"],res:{v:4,n:3,a:2}},
          {id:"s3t4",name:"Coordinate Geometry",icon:"📈",periods:12,subtopics:["Distance & midpoint","Gradient","y=mx+c","Parallel & perpendicular lines"],res:{v:3,n:3,a:2}},
          {id:"s3t5",name:"Vectors 2D",icon:"→",periods:12,subtopics:["Notation & representation","Addition & subtraction","Scalar multiplication","Position vectors","Magnitude"],res:{v:3,n:2,a:2}},
          {id:"s3t6",name:"Statistics — Measures",icon:"σ",periods:10,subtopics:["Mean from freq table","Median grouped data","IQR","Cumulative frequency curves"],res:{v:2,n:3,a:1}},
        ]},
      s4:{label:"Senior 4",summary:"S4 is the UCE year. You consolidate all O-Level topics, meet calculus fundamentals, and prepare with past papers for UNEB examinations.",
        topics:[
          {id:"s4t1",name:"Functions",icon:"f(x)",periods:14,subtopics:["Domain & range","Function types","Composite functions","Inverse functions","Graphs"],res:{v:4,n:3,a:2}},
          {id:"s4t2",name:"Further Trigonometry",icon:"cos",periods:12,subtopics:["sin²+cos²=1 identity","Solving trig equations","Trig graphs","Transformations"],res:{v:3,n:3,a:2}},
          {id:"s4t3",name:"Circle Theorems",icon:"⊙",periods:10,subtopics:["Angle at centre","Same segment","Tangent-radius","Alternate segment theorem"],res:{v:3,n:2,a:1}},
          {id:"s4t4",name:"Calculus Intro",icon:"∂",periods:12,subtopics:["Gradient concept","Differentiation polynomials","Basic integration","Maxima & minima"],res:{v:3,n:3,a:2}},
          {id:"s4t5",name:"Financial Mathematics",icon:"💰",periods:8,subtopics:["Simple & compound interest","Hire purchase","Appreciation & depreciation","VAT"],res:{v:2,n:2,a:1}},
          {id:"s4t6",name:"UCE Revision",icon:"✏️",periods:14,subtopics:["Paper 1 — Pure","Paper 2 — Applied","Past papers","Exam technique","Common errors"],res:{v:5,n:5,a:4}},
        ]},
    }
  },
  alevel:{
    label:"A-Level Mathematics",
    subjects:{
      principal:{label:"Principal Mathematics",classes:{
        s5:{label:"Senior 5",terms:[
          {term:"Term 1",periods:96,topics:[
            {id:"s5t1",name:"Numerical Concepts",icon:"π",periods:10,subtopics:["1.1 Indices","1.2 Logarithms","1.3 Surds"],res:{v:3,n:2,a:1}},
            {id:"s5t2",name:"Equations & Inequalities",icon:"≠",periods:26,subtopics:["2.1 Linear & simultaneous","2.2 Quadratic equations","2.3 Quadratic inequalities","2.4 Polynomials"],res:{v:6,n:4,a:3}},
            {id:"s5t3",name:"Coordinate Geometry 1",icon:"📐",periods:12,subtopics:["3.1 Straight lines"],res:{v:3,n:2,a:2}},
            {id:"s5t4",name:"Partial Fractions",icon:"÷",periods:8,subtopics:["4.1 Linear factor","4.2 Quadratic factor","4.3 Repeated factor","4.4 Improper fraction"],res:{v:2,n:2,a:1}},
            {id:"s5t5",name:"Trigonometry",icon:"sin",periods:25,subtopics:["5.1 Trig ratios","5.2 Clockwise angles","5.3 sin/cos/tan graphs","5.4 Compound angle formulae","5.5 Solution of triangles"],res:{v:6,n:4,a:3}},
            {id:"s5t6",name:"Descriptive Statistics",icon:"📊",periods:15,subtopics:["6.1 Measures of dispersion","6.2 Relative positions"],res:{v:3,n:3,a:2}},
          ]},
          {term:"Term 2",periods:96,topics:[
            {id:"s5t7",name:"Correlation & Scatter",icon:"📉",periods:8,subtopics:["7.1 Scatter diagram","7.2 Correlation"],res:{v:2,n:2,a:1}},
            {id:"s5t8",name:"Dynamics 1",icon:"⚡",periods:20,subtopics:["8.1 Resultant forces","8.2 Friction","8.3 Connected particles"],res:{v:4,n:3,a:2}},
            {id:"s5t9",name:"Differentiation 1",icon:"d/dx",periods:20,subtopics:["10.1 Gradient","10.2 Gradient functions","10.3 Composite","10.4 Implicit","10.5 Product & quotient","10.6 Applications"],res:{v:5,n:4,a:3}},
            {id:"s5t10",name:"Integration 1",icon:"∫",periods:22,subtopics:["11.1 Indefinite integral","11.2 Definite integral","11.3 Area & volume","11.4 Mean value"],res:{v:5,n:4,a:3}},
            {id:"s5t11",name:"Permutations & Combinations",icon:"nCr",periods:10,subtopics:["12.1 Permutations","12.2 Combinations","12.3 Probability applications"],res:{v:2,n:2,a:1}},
          ]},
          {term:"Term 3",periods:96,topics:[
            {id:"s5t12",name:"Series",icon:"Σ",periods:20,subtopics:["13.1 AP","13.2 GP","13.3 Proof by induction","13.4 Binomial expansion"],res:{v:4,n:3,a:2}},
            {id:"s5t13",name:"Random Variables",icon:"X~",periods:10,subtopics:["14.1 Discrete r.v.","14.2 Continuous r.v."],res:{v:3,n:2,a:2}},
            {id:"s5t14",name:"Probability Distributions",icon:"P(X)",periods:30,subtopics:["15.1 Binomial","15.2 Uniform rectangular","15.3 Normal","15.4 Normal approx to binomial"],res:{v:7,n:4,a:3}},
            {id:"s5t15",name:"Error Analysis",icon:"Δ",periods:16,subtopics:["16.1 Types of errors","16.2 Propagation of errors","16.3 Errors in functions"],res:{v:3,n:3,a:2}},
          ]},
        ]},
        s6:{label:"Senior 6",terms:[
          {term:"Term 1",periods:96,topics:[
            {id:"s6t1",name:"Vectors",icon:"→",periods:22,subtopics:["17.1 Vectors in 3D","17.2 Lines in 2D & 3D","17.3 Planes"],res:{v:5,n:3,a:2}},
            {id:"s6t2",name:"Differentiation 2",icon:"d²/dx²",periods:40,subtopics:["18.1 Trig functions","18.2 Exponential & log","18.3 Maclaurin's theory","18.4 Further curve sketching"],res:{v:8,n:5,a:4}},
            {id:"s6t3",name:"Integration 2",icon:"∫∫",periods:34,subtopics:["19.1 Change of variables","19.2 Exponential & log","19.3 Trig functions","19.4 Partial fractions","19.5 Integration by parts"],res:{v:8,n:5,a:4}},
          ]},
          {term:"Term 2",periods:96,topics:[
            {id:"s6t4",name:"Dynamics 2",icon:"🚀",periods:28,subtopics:["20.1 Resultant velocity","20.2 Relative motion","20.3 Projectiles"],res:{v:5,n:3,a:3}},
            {id:"s6t5",name:"Trapezium Rule",icon:"⌂",periods:6,subtopics:["21.1 Estimating integral","21.2 Percentage error"],res:{v:2,n:1,a:1}},
            {id:"s6t6",name:"Sampling Distribution",icon:"x̄",periods:12,subtopics:["22.1 Sampling mean dist.","22.2 Point estimation","22.3 Confidence intervals"],res:{v:3,n:2,a:2}},
            {id:"s6t7",name:"Iterative Methods",icon:"→∞",periods:22,subtopics:["23.1 Interpolation","23.2 Location of roots","23.3 Newton-Raphson","23.4 Linear interpolation"],res:{v:4,n:3,a:2}},
            {id:"s6t8",name:"Coordinate Geometry 2",icon:"∘",periods:28,subtopics:["24.1 Locus","24.2 Circles","24.3 Parabola & ellipse"],res:{v:5,n:4,a:3}},
          ]},
          {term:"Term 3",periods:70,topics:[
            {id:"s6t9",name:"Complex Numbers",icon:"i",periods:28,subtopics:["25.1 Imaginary numbers","25.2 Algebra of complex numbers","25.3 Argand diagram","25.4 Locus","25.5 De Moivre's theorem"],res:{v:6,n:4,a:3}},
            {id:"s6t10",name:"Differential Equations",icon:"dy/dx",periods:26,subtopics:["26.1 Introduction","26.2 First-order DEs","26.3 Applications"],res:{v:5,n:4,a:3}},
            {id:"s6t11",name:"Flow Charts & Algorithms",icon:"⬛",periods:16,subtopics:["27.1 Algorithms & flow charts","27.2 Dry runs"],res:{v:3,n:2,a:2}},
          ]},
        ]},
      }},
      applied:{label:"Applied Mathematics",classes:{
        s5:{label:"S5 Applied",terms:[{term:"All Terms",periods:288,topics:[
          {id:"ap1",name:"Kinematics",icon:"🏃",periods:24,subtopics:["Straight-line motion","v-t graphs","Constant acceleration","Variable acceleration"],res:{v:4,n:3,a:2}},
          {id:"ap2",name:"Forces & Newton's Laws",icon:"F=ma",periods:20,subtopics:["Force diagrams","Newton's laws","Connected particles","Inclined planes"],res:{v:4,n:3,a:2}},
          {id:"ap3",name:"Work, Energy & Power",icon:"⚡",periods:16,subtopics:["Work done","KE & PE","Conservation of energy","Power"],res:{v:3,n:2,a:2}},
          {id:"ap4",name:"Momentum & Impulse",icon:"p",periods:14,subtopics:["Linear momentum","Impulse","Conservation","Collisions"],res:{v:3,n:2,a:2}},
          {id:"ap5",name:"Statistics & Data",icon:"📊",periods:20,subtopics:["Central tendency","Dispersion","Normal distribution","Hypothesis testing"],res:{v:4,n:3,a:2}},
          {id:"ap6",name:"Probability",icon:"P",periods:18,subtopics:["Classical probability","Conditional probability","Bayes' theorem","Distributions"],res:{v:3,n:3,a:2}},
        ]}]},
        s6:{label:"S6 Applied",terms:[{term:"All Terms",periods:288,topics:[
          {id:"ap7",name:"Circular Motion",icon:"⟲",periods:20,subtopics:["Angular velocity","Centripetal force","Vertical circles","Conical pendulum"],res:{v:4,n:3,a:2}},
          {id:"ap8",name:"Simple Harmonic Motion",icon:"~",periods:16,subtopics:["SHM definition","Equation of SHM","Period & amplitude","Springs & pendulums"],res:{v:3,n:2,a:2}},
          {id:"ap9",name:"Regression & Correlation",icon:"r",periods:18,subtopics:["Scatter diagrams","Pearson's r","Lines of best fit","Spearman's rank"],res:{v:3,n:3,a:2}},
          {id:"ap10",name:"Hypothesis Testing",icon:"H₀",periods:20,subtopics:["Null hypothesis","Type I & II errors","z-test & t-test","Chi-squared"],res:{v:4,n:3,a:3}},
        ]}]},
      }},
      subsidiary:{label:"Subsidiary Mathematics",classes:{
        s5:{label:"S5 Subsidiary",terms:[{term:"All Terms",periods:180,topics:[
          {id:"sub1",name:"Algebra Review",icon:"α",periods:20,subtopics:["Quadratics","Simultaneous equations","Inequalities","Polynomials"],res:{v:4,n:3,a:2}},
          {id:"sub2",name:"Calculus Intro",icon:"∂",periods:20,subtopics:["Differentiation","Applications","Basic integration","Area"],res:{v:4,n:3,a:2}},
          {id:"sub3",name:"Statistics Basics",icon:"📊",periods:18,subtopics:["Frequency distributions","Mean/median/mode","Standard deviation","Normal distribution"],res:{v:3,n:3,a:2}},
          {id:"sub4",name:"Matrices",icon:"M",periods:16,subtopics:["Operations","Determinants","Inverse 2×2","Systems of equations"],res:{v:3,n:2,a:2}},
        ]}]},
        s6:{label:"S6 Subsidiary",terms:[{term:"All Terms",periods:180,topics:[
          {id:"sub5",name:"Further Calculus",icon:"∫",periods:22,subtopics:["Integration by substitution","Definite integrals","Volume of revolution","Basic DEs"],res:{v:4,n:3,a:2}},
          {id:"sub6",name:"Probability",icon:"P",periods:18,subtopics:["Probability rules","Conditional probability","Binomial & Poisson"],res:{v:3,n:3,a:2}},
          {id:"sub7",name:"Vectors",icon:"→",periods:14,subtopics:["Vector operations","Dot product","Cross product","Applications"],res:{v:3,n:2,a:1}},
        ]}]},
      }},
    }
  }
};

// ─────────────────────────────────────────────────────────────────
//  SEED DATA
// ─────────────────────────────────────────────────────────────────
const SEED_POSTS = [
  {id:1,classId:"s5p",author:"Aisha Nakato",ini:"AN",time:"2h ago",text:"How do you differentiate y = sin²(3x)? I keep confusing myself with the chain rule.",img:null,likes:7,replies:[
    {author:"Joshua M",ini:"JM",text:"Use chain rule: let u=sin(3x). Then dy/dx = 2sin(3x)·3cos(3x) = 3sin(6x).",ai:false,time:"1h ago"},
    {author:"Aluga 2.0",ini:"π",text:"Step 1: Let u = sin(3x), so y = u²\nStep 2: dy/du = 2u, du/dx = 3cos(3x)\nStep 3: dy/dx = 6sin(3x)cos(3x) = 3sin(6x) ✓\nUsing double-angle identity: sin(6x) = 2sin(3x)cos(3x)",ai:true,time:"1h ago"},
  ],tags:["differentiation","chain-rule"],open:false,saved:false},
  {id:2,classId:"s5p",author:"David Ssemakula",ini:"DS",time:"5h ago",text:"Can someone explain the vector equation of a line in 3D? The notes are confusing me.",img:null,likes:12,replies:[
    {author:"Grace Akello",ini:"GA",text:"r = a + λb, where a is any point on the line and b is the direction vector.",ai:false,time:"4h ago"},
  ],tags:["vectors","3D"],open:false,saved:true},
  {id:3,classId:"s4",author:"Patricia N",ini:"PN",time:"1d ago",text:"When do you use the sine rule vs cosine rule? I always pick the wrong one in exams.",img:null,likes:18,replies:[],tags:["trigonometry"],open:false,saved:false},
];

const PROMO_DATA = [
  {from:"S1",to:"S2",n:78},{from:"S2",to:"S3",n:82},
  {from:"S3",to:"S4",n:75},{from:"S4",to:"S5",n:64},{from:"S5",to:"S6",n:91}
];

const TRAINING_SEED = [
  {id:"t1",src:"Discussion",cls:"S5 Principal",q:"Differentiate y = sin²(3x)",a:"dy/dx = 3sin(6x) using chain rule + double angle identity",qual:92,status:"approved"},
  {id:"t2",src:"Discussion",cls:"S5",q:"Vector equation of a line in 3D?",a:"r = a + λb, a is position vector, b is direction vector",qual:88,status:"approved"},
  {id:"t3",src:"Assignment",cls:"S6",q:"Find ∫sin²(x)dx",a:"x/2 − sin(2x)/4 + C using half-angle identity",qual:95,status:"approved"},
  {id:"t4",src:"Teacher notes",cls:"S5 Term 1",q:"Simplify log₂8 + log₂4",a:"log₂32 = 5",qual:97,status:"approved"},
  {id:"t5",src:"Discussion",cls:"S4",q:"Sine rule vs cosine rule?",a:"Sine when 2 angles known; cosine when 2 sides + included angle known",qual:71,status:"review"},
];

// ─────────────────────────────────────────────────────────────────
//  ALUGA SYSTEM PROMPT
// ─────────────────────────────────────────────────────────────────
const ALUGA_PROMPT = `You are Aluga 2.0, the AI mathematics tutor for Pi-Mathematics CBC Academy, Uganda.

You teach O-Level (S1–S4) and A-Level (S5–S6) mathematics following the NCDC syllabus exactly.

Rules:
1. Always show complete step-by-step working — UACE/UCE examiners award marks for method.
2. Use clear simple language for Ugandan secondary students.
3. After every solution, verify by substitution and state the answer clearly.
4. When analysing a photo of a problem, describe what you see then solve it.
5. Format maths with ^ for powers, sqrt() for roots, fractions as a/b.
6. Note the topic/subtopic number from the syllabus (e.g. "Topic 5.4 — Compound angles").
7. Be encouraging. Many students fear maths — build their confidence.
8. If stuck, give a structured hint before the full solution.
9. For discussion replies, be brief (3–5 sentences) and mathematically precise.
10. Focus exclusively on mathematics.`;

// ─────────────────────────────────────────────────────────────────
//  STORAGE HELPERS
// ─────────────────────────────────────────────────────────────────
const LS = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } },
  set: (k,v) => localStorage.setItem(k, JSON.stringify(v)),
  del: k => localStorage.removeItem(k),
};

const offlineGet = () => LS.get("pi_offline") || [];
const offlineAdd = (id, name) => {
  const items = offlineGet().filter(i => i.id !== id);
  items.push({id, name, at: Date.now(), expires: Date.now() + 46*3600*1000});
  LS.set("pi_offline", items);
};

// ─────────────────────────────────────────────────────────────────
//  TINY DESIGN SYSTEM COMPONENTS
// ─────────────────────────────────────────────────────────────────
const s = {
  // Surface card
  card: {background:"var(--surf)",border:"0.5px solid var(--bdr)",borderRadius:"var(--r)",padding:"16px"},
  cardSm: {background:"var(--surf)",border:"0.5px solid var(--bdr)",borderRadius:"var(--rs)",padding:"12px 14px"},
  // Buttons
  btnPrimary: {background:"var(--g)",color:"#fff",border:"none",padding:"10px 20px",borderRadius:"var(--rs)",fontSize:14,fontWeight:500,cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6},
  btnOutline: {background:"transparent",color:"var(--g)",border:"1.5px solid var(--g)",padding:"9px 18px",borderRadius:"var(--rs)",fontSize:14,fontWeight:500,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:6},
  btnGhost: {background:"transparent",color:"var(--txt2)",border:"1px solid var(--bdr)",padding:"8px 16px",borderRadius:"var(--rs)",fontSize:13,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:6},
  btnSm: {padding:"6px 14px",fontSize:12},
  btnFull: {width:"100%",justifyContent:"center"},
  // Inputs
  input: {width:"100%",padding:"10px 14px",border:"1.5px solid var(--bdr)",borderRadius:"var(--rs)",fontSize:14,background:"var(--surf)",color:"var(--txt)"},
  // Tags
  tagGreen: {display:"inline-flex",alignItems:"center",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:500,background:"var(--gl)",color:"var(--g)"},
  tagAmber: {display:"inline-flex",alignItems:"center",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:500,background:"var(--al)",color:"var(--am)"},
  tagBlue: {display:"inline-flex",alignItems:"center",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:500,background:"var(--infol)",color:"var(--info)"},
  tagRed: {display:"inline-flex",alignItems:"center",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:500,background:"var(--dangerl)",color:"var(--danger)"},
};

const Btn = ({variant="primary",sm,full,style:sx,children,...p}) => {
  const base = variant==="primary"?s.btnPrimary:variant==="outline"?s.btnOutline:s.btnGhost;
  return <button style={{...base,...(sm?s.btnSm:{}),...(full?s.btnFull:{}),...sx}} {...p}>{children}</button>;
};

const Tag = ({color="green",children}) => {
  const st = color==="green"?s.tagGreen:color==="amber"?s.tagAmber:color==="blue"?s.tagBlue:s.tagRed;
  return <span style={st}>{children}</span>;
};

const Avatar = ({initials,isAI,size=34,style:sx}) => (
  <div style={{width:size,height:size,borderRadius:"50%",background:isAI?"var(--g2)":"var(--dark)",
    display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,
    fontSize:isAI?Math.round(size*.55):Math.round(size*.38),fontWeight:600,color:"#fff",
    fontStyle:isAI?"italic":"normal",border:isAI?"2px solid var(--gm)":"none",...sx}}>
    {isAI?"π":initials}
  </div>
);

const Notice = ({type="green",children}) => {
  const colors = {green:{bg:"var(--gl)",bdr:"var(--bdr2)",c:"var(--g)"},amber:{bg:"var(--al)",bdr:"#ffc947",c:"var(--am)"},blue:{bg:"var(--infol)",bdr:"#90caf9",c:"var(--info)"},red:{bg:"var(--dangerl)",bdr:"#ef9a9a",c:"var(--danger)"}};
  const {bg,bdr,c} = colors[type]||colors.green;
  return <div style={{background:bg,border:`1px solid ${bdr}`,borderRadius:"var(--rs)",padding:"10px 14px",fontSize:13,color:c,marginBottom:14,lineHeight:1.6}}>{children}</div>;
};

const Divider = () => <div style={{height:"0.5px",background:"var(--bdr)",margin:"12px 0"}}/>;

const Spinner = () => <div style={{width:18,height:18,border:"2px solid #e5e7eb",borderTopColor:"var(--g)",borderRadius:"50%",animation:"spin .7s linear infinite"}}/>;

// ─────────────────────────────────────────────────────────────────
//  MAIN APP
// ─────────────────────────────────────────────────────────────────
export default function App() {
  // ── inject CSS ──
  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = CSS;
    document.head.appendChild(el);
    return () => document.head.removeChild(el);
  }, []);

  // ── state ──
  const [screen, setScreen] = useState("landing"); // landing | auth | app
  const [authTab, setAuthTab] = useState("signup");
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [activeTopic, setActiveTopic] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [pendingImg, setPendingImg] = useState(null);
  const [posts, setPosts] = useState(SEED_POSTS);
  const [promoStates, setPromoStates] = useState(PROMO_DATA.map(()=>"pending"));
  const [trainingData, setTrainingData] = useState(TRAINING_SEED);
  const [offlineItems, setOfflineItems] = useState(offlineGet());
  const [questions, setQuestions] = useState([
    {text:"Solve 2x² – 5x – 3 = 0 by factorisation.",marks:4},
    {text:"The sum of two numbers is 15 and their product is 54. Find them.",marks:6},
  ]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const isMobile = () => window.innerWidth < 768;

  // ── auth ──
  useEffect(() => {
    const saved = LS.get("pi_user");
    if (saved) { setUser(saved); setScreen("app"); return; }
    const guest = LS.get("pi_guest");
    if (guest && Date.now() < guest.expiresAt) { setUser(guest); setScreen("app"); }
  }, []);

  const saveUser = u => { LS.set("pi_user", u); setUser(u); setScreen("app"); };

  const startGuest = () => {
    const saved = LS.get("pi_guest");
    if (saved && Date.now() < saved.expiresAt) { setUser(saved); setScreen("app"); return; }
    const g = {name:"Guest",role:"guest",plan:"guest",level:"alevel",class:"s5",subject:"principal",
      initials:"π",guestStart:Date.now(),expiresAt:Date.now()+48*3600*1000,aiUsed:0,aiLimit:5};
    LS.set("pi_guest",g); setUser(g); setScreen("app");
  };

  const logout = () => { LS.del("pi_user"); LS.del("pi_guest"); setUser(null); setScreen("landing"); setPage("dashboard"); };

  const isGuest = user?.plan==="guest";
  const isTeacher = user?.role==="teacher";
  const guestLeft = () => isGuest ? Math.max(0,(user.aiLimit||5)-(user.aiUsed||0)) : 999;
  const guestHrs = () => isGuest ? Math.max(0,(user.expiresAt-Date.now())/3600000).toFixed(1) : 0;

  const useGuestQ = () => {
    if (!isGuest) return true;
    if (guestLeft()<=0) return false;
    const u = {...user, aiUsed:(user.aiUsed||0)+1};
    LS.set("pi_guest",u); setUser(u); return true;
  };

  // ── navigation ──
  const nav = (p, topic=null) => {
    setPage(p); setActiveTopic(topic);
    setMenuOpen(false); setMoreOpen(false);
    window.scrollTo({top:0,behavior:"smooth"});
  };

  // ── offline ──
  const dlOffline = (id, name) => {
    if (isGuest) { alert("🔒 Offline downloads require an account. Sign up free for 7-day trial."); return; }
    offlineAdd(id, name);
    setOfflineItems(offlineGet());
    alert(`✅ Saved offline for 46 hours: "${name}"`);
  };

  // ── Aluga API ──
  const callAluga = async (messages, onChunk) => {
    const res = await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,
        system:ALUGA_PROMPT,messages})
    });
    const d = await res.json();
    return d.content?.[0]?.text || "Sorry, I could not process that.";
  };

  // ─── RENDER SCREENS ───────────────────────────────────────────
  if (screen==="landing") return (
    <Landing onSignup={()=>{setAuthTab("signup");setScreen("auth")}}
             onLogin={()=>{setAuthTab("login");setScreen("auth")}}
             onGuest={startGuest}/>
  );

  if (screen==="auth") return (
    <AuthScreen tab={authTab} setTab={setAuthTab}
      onBack={()=>setScreen("landing")}
      onGuest={startGuest}
      onSuccess={saveUser}/>
  );

  // ─── MAIN APP SHELL ───────────────────────────────────────────
  const pageProps = {user,page,nav,activeTopic,setActiveTopic,chatHistory,setChatHistory,
    pendingImg,setPendingImg,posts,setPosts,promoStates,setPromoStates,
    trainingData,setTrainingData,offlineItems,setOfflineItems,questions,setQuestions,
    dlOffline,callAluga,isGuest,isTeacher,guestLeft,guestHrs,useGuestQ,logout};

  const studentNavItems = [
    {id:"dashboard",icon:"🏠",label:"Home"},
    {id:"syllabus",icon:"📚",label:"Topics"},
    {id:"discuss",icon:"💬",label:"Discuss"},
    {id:"aluga",icon:"✨",label:"Aluga AI"},
    {id:"__more",icon:"☰",label:"More"},
  ];
  const teacherNavItems = [
    {id:"dashboard",icon:"🏠",label:"Home"},
    {id:"upload",icon:"⬆",label:"Upload"},
    {id:"discuss",icon:"👥",label:"Students"},
    {id:"aluga",icon:"✨",label:"Aluga AI"},
    {id:"__more",icon:"☰",label:"More"},
  ];
  const guestNavItems = [
    {id:"dashboard",icon:"🏠",label:"Home"},
    {id:"syllabus",icon:"📚",label:"Browse"},
    {id:"aluga",icon:"✨",label:"AI ("+guestLeft()+")"},
    {id:"__signup",icon:"🔑",label:"Sign Up"},
  ];

  const navItems = isTeacher ? teacherNavItems : isGuest ? guestNavItems : studentNavItems;

  const sidebarLinks = isTeacher
    ? [{id:"dashboard",icon:"🏠",label:"Dashboard"},{id:"upload",icon:"⬆",label:"Upload Content"},
       {id:"questions",icon:"📝",label:"Question Builder"},{id:"discuss",icon:"💬",label:"Discussion / Students"},
       {id:"promotion",icon:"⬆⬆",label:"Auto-Promotion"},{id:"training",icon:"🧠",label:"Aluga Training"},
       {id:"aluga-config",icon:"🤖",label:"Aluga 2.0 Config"},{id:"subscribers",icon:"👥",label:"Subscribers"},
       {id:"content-guide",icon:"📖",label:"Content Guide"},{id:"aluga",icon:"✨",label:"Test Aluga 2.0"},
      ]
    : isGuest
    ? [{id:"dashboard",icon:"🏠",label:"Dashboard"},{id:"syllabus",icon:"📚",label:"Browse Topics"},
       {id:"aluga",icon:"✨",label:`Aluga 2.0 (${guestLeft()} left)`}]
    : [{id:"dashboard",icon:"🏠",label:"Dashboard"},{id:"syllabus",icon:"📚",label:"My Topics"},
       {id:"aluga",icon:"✨",label:"Aluga 2.0 AI"},{id:"discuss",icon:"💬",label:"Class Discussion"},
       {id:"assignments",icon:"📝",label:"Assignments"},{id:"offline",icon:"📶",label:"Offline Downloads"},
       {id:"progress",icon:"📊",label:"My Progress"}];

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100vh",overflow:"hidden"}}>
      {/* Top Nav */}
      <TopNav user={user} isGuest={isGuest} guestHrs={guestHrs} onMenu={()=>setMenuOpen(!menuOpen)}
        onProfile={()=>nav("profile")} logout={logout}/>

      <div style={{display:"flex",flex:1,overflow:"hidden"}}>
        {/* Desktop Sidebar */}
        <div style={{width:220,flexShrink:0,background:"var(--surf)",borderRight:"0.5px solid var(--bdr)",
          overflowY:"auto",display:"none"}} id="desktop-sidebar"
          className="desktop-sidebar">
          <Sidebar links={sidebarLinks} page={page} nav={nav} user={user} isGuest={isGuest} guestHrs={guestHrs}/>
        </div>

        {/* Mobile Drawer Overlay */}
        {menuOpen && (
          <div style={{position:"fixed",inset:0,zIndex:200,display:"flex"}} onClick={()=>setMenuOpen(false)}>
            <div style={{width:260,background:"var(--surf)",height:"100%",overflowY:"auto",boxShadow:"2px 0 12px rgba(0,0,0,.2)"}}
              onClick={e=>e.stopPropagation()}>
              <div style={{background:"var(--dark)",padding:"16px",display:"flex",alignItems:"center",gap:10}}>
                <PiLogo size={32}/>
                <div>
                  <div style={{color:"#fff",fontSize:15,fontWeight:600}}>π Pi-Mathematics</div>
                  <div style={{color:"rgba(255,255,255,.5)",fontSize:12}}>CBC Academy</div>
                </div>
                <button onClick={()=>setMenuOpen(false)} style={{marginLeft:"auto",background:"none",border:"none",color:"#fff",fontSize:20,cursor:"pointer",padding:4}}>✕</button>
              </div>
              <Sidebar links={sidebarLinks} page={page} nav={nav} user={user} isGuest={isGuest} guestHrs={guestHrs}/>
            </div>
          </div>
        )}

        {/* More drawer for mobile */}
        {moreOpen && (
          <div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(0,0,0,.5)"}} onClick={()=>setMoreOpen(false)}>
            <div style={{position:"absolute",bottom:62,left:0,right:0,background:"var(--surf)",
              borderRadius:"16px 16px 0 0",padding:"16px",maxHeight:"60vh",overflowY:"auto"}}
              onClick={e=>e.stopPropagation()}>
              <div style={{fontSize:12,fontWeight:600,color:"var(--txt3)",textTransform:"uppercase",letterSpacing:.8,marginBottom:12}}>More</div>
              {(isTeacher
                ? [{id:"questions",icon:"📝",label:"Question Builder"},{id:"promotion",icon:"⬆",label:"Auto-Promotion"},
                   {id:"training",icon:"🧠",label:"Aluga Training"},{id:"subscribers",icon:"👥",label:"Subscribers"},
                   {id:"aluga-config",icon:"🤖",label:"Aluga Config"},{id:"content-guide",icon:"📖",label:"Content Guide"}]
                : [{id:"assignments",icon:"📝",label:"Assignments"},{id:"offline",icon:"📶",label:"Offline Downloads"},
                   {id:"progress",icon:"📊",label:"My Progress"},{id:"profile",icon:"👤",label:"My Account"}]
              ).map(item=>(
                <button key={item.id} onClick={()=>{nav(item.id);setMoreOpen(false);}}
                  style={{display:"flex",alignItems:"center",gap:12,width:"100%",padding:"12px 8px",
                    background:"none",border:"none",cursor:"pointer",fontSize:15,textAlign:"left",
                    borderBottom:"0.5px solid var(--bdr)",color:"var(--txt)"}}>
                  <span style={{fontSize:20,width:28}}>{item.icon}</span>{item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div style={{flex:1,overflowY:"auto",paddingBottom:72}} className="main-scroll">
          <div style={{maxWidth:900,margin:"0 auto",padding:"16px 14px"}}>
            <CurrentPage {...pageProps}/>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <nav style={{position:"fixed",bottom:0,left:0,right:0,background:"var(--surf)",
        borderTop:"0.5px solid var(--bdr)",display:"flex",zIndex:100,height:"var(--bot-h)"}}
        className="bot-nav">
        {navItems.map(item => (
          <button key={item.id} onClick={()=>{
            if(item.id==="__more"){setMoreOpen(!moreOpen);return;}
            if(item.id==="__signup"){setScreen("landing");setAuthTab("signup");return;}
            nav(item.id);
          }}
            style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
              gap:3,background:"none",border:"none",cursor:"pointer",
              color: page===item.id?"var(--g)":"var(--txt3)",
              borderTop: page===item.id?"2px solid var(--g)":"2px solid transparent",
              fontSize:10,fontWeight:500,paddingBottom:4}}>
            <span style={{fontSize:20,lineHeight:1}}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Inject desktop sidebar visibility via style */}
      <style>{`
        @media(min-width:768px){
          .desktop-sidebar{display:block!important}
          .main-scroll{padding-bottom:0!important}
          nav.bot-nav{display:none!important}
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TOP NAV
// ─────────────────────────────────────────────────────────────────
function PiLogo({size=36}) {
  return (
    <div style={{width:size,height:size,background:"var(--g2)",borderRadius:Math.round(size*.25),
      display:"flex",alignItems:"center",justifyContent:"center",
      fontSize:Math.round(size*.6),fontStyle:"italic",fontWeight:800,color:"#fff",flexShrink:0}}>
      π
    </div>
  );
}

function TopNav({user,isGuest,guestHrs,onMenu,onProfile,logout}) {
  return (
    <header style={{background:"var(--dark)",height:"var(--nav-h)",display:"flex",alignItems:"center",
      padding:"0 14px",gap:10,flexShrink:0,position:"sticky",top:0,zIndex:100,
      boxShadow:"0 1px 8px rgba(0,0,0,.3)"}}>
      <button onClick={onMenu} style={{background:"none",border:"none",color:"rgba(255,255,255,.7)",
        fontSize:20,cursor:"pointer",padding:"4px 8px",marginRight:2}}>☰</button>
      <PiLogo size={32}/>
      <div style={{flex:1,minWidth:0}}>
        <div style={{color:"#fff",fontSize:15,fontWeight:700,letterSpacing:"-.3px",lineHeight:1,
          whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
          π Pi-Mathematics <span style={{fontWeight:400,opacity:.6,fontSize:13}}>CBC Academy</span>
        </div>
      </div>
      {isGuest && (
        <div style={{background:"rgba(239,159,39,.2)",border:"1px solid rgba(239,159,39,.5)",
          color:"#EF9F27",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:600,flexShrink:0}}>
          👁 {guestHrs()}h left
        </div>
      )}
      {user && !isGuest && user.plan==="trial" && (
        <div style={{background:"var(--am)",color:"#fff",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:600,flexShrink:0}}>
          Trial
        </div>
      )}
      <button onClick={onProfile} style={{width:34,height:34,borderRadius:"50%",background:"var(--g2)",
        border:"2px solid rgba(255,255,255,.2)",display:"flex",alignItems:"center",justifyContent:"center",
        fontSize:13,fontWeight:700,color:"#fff",cursor:"pointer",flexShrink:0}}>
        {isGuest?"👁":user?.initials||"?"}
      </button>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────
//  SIDEBAR
// ─────────────────────────────────────────────────────────────────
function Sidebar({links,page,nav,user,isGuest,guestHrs}) {
  return (
    <div>
      {/* User chip */}
      <div style={{padding:"12px 16px",borderBottom:"0.5px solid var(--bdr)",marginBottom:4}}>
        {isGuest ? (
          <>
            <div style={{fontSize:11,color:"var(--am)",fontWeight:700,textTransform:"uppercase",letterSpacing:.6}}>👁 Guest Preview</div>
            <div style={{fontSize:13,fontWeight:600,color:"var(--txt)",marginTop:2}}>{guestHrs()}h remaining</div>
          </>
        ) : (
          <>
            <div style={{fontSize:11,color:"var(--txt3)",fontWeight:600,textTransform:"uppercase",letterSpacing:.6}}>
              {user?.role==="teacher"?"Teacher":"Enrolled"}
            </div>
            <div style={{fontSize:14,fontWeight:700,color:"var(--g)",marginTop:2}}>{user?.name?.split(" ")[0]}</div>
            <div style={{fontSize:12,color:"var(--txt2)"}}>{user?.role==="teacher"?"Admin":(user?.class||"").toUpperCase()}</div>
          </>
        )}
      </div>
      {links.map(l => (
        <button key={l.id} onClick={()=>nav(l.id)}
          style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"9px 16px",
            background: page===l.id?"var(--gl)":"transparent",
            color: page===l.id?"var(--g)":"var(--txt2)",
            borderLeft: page===l.id?"3px solid var(--g)":"3px solid transparent",
            border:"none",cursor:"pointer",fontSize:14,fontWeight: page===l.id?600:400,
            textAlign:"left",transition:"all .12s"}}>
          <span style={{width:18,textAlign:"center",fontSize:15}}>{l.icon}</span>
          {l.label}
        </button>
      ))}
      {isGuest && (
        <div style={{padding:"14px 16px",marginTop:8}}>
          <Btn full style={{fontSize:13}} onClick={()=>alert("Redirect to sign up")}>Create Free Account →</Btn>
          <div style={{textAlign:"center",fontSize:12,color:"var(--txt3)",marginTop:6}}>7-day trial · No payment</div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  PAGE ROUTER
// ─────────────────────────────────────────────────────────────────
function CurrentPage(props) {
  const {page} = props;
  const pages = {
    dashboard:<DashboardPage {...props}/>,
    syllabus:<SyllabusPage {...props}/>,
    topic:<TopicPage {...props}/>,
    aluga:<AlugaPage {...props}/>,
    discuss:<DiscussPage {...props}/>,
    assignments:<AssignmentsPage {...props}/>,
    offline:<OfflinePage {...props}/>,
    progress:<ProgressPage {...props}/>,
    profile:<ProfilePage {...props}/>,
    upload:<UploadPage {...props}/>,
    questions:<QuestionBuilderPage {...props}/>,
    promotion:<PromotionPage {...props}/>,
    training:<TrainingPage {...props}/>,
    "aluga-config":<AlugaConfigPage {...props}/>,
    subscribers:<SubscribersPage {...props}/>,
    "content-guide":<ContentGuidePage {...props}/>,
  };
  return pages[page] || <DashboardPage {...props}/>;
}

// ─────────────────────────────────────────────────────────────────
//  LANDING
// ─────────────────────────────────────────────────────────────────
function Landing({onSignup,onLogin,onGuest}) {
  return (
    <div style={{minHeight:"100vh",background:"var(--dark)",display:"flex",flexDirection:"column"}}>
      <nav style={{background:"rgba(13,31,23,.95)",padding:"0 16px",display:"flex",alignItems:"center",
        justifyContent:"space-between",height:56,position:"sticky",top:0,zIndex:100,
        borderBottom:"0.5px solid rgba(255,255,255,.06)"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <PiLogo size={32}/>
          <span style={{color:"#fff",fontSize:17,fontWeight:700,letterSpacing:"-.3px"}}>
            π Pi-Mathematics <span style={{fontWeight:400,opacity:.6,fontSize:13}}>CBC Academy</span>
          </span>
        </div>
        <div style={{display:"flex",gap:8}}>
          <Btn variant="ghost" sm style={{color:"rgba(255,255,255,.8)",borderColor:"rgba(255,255,255,.2)"}} onClick={onLogin}>Sign In</Btn>
          <Btn sm onClick={onSignup}>Get Started</Btn>
        </div>
      </nav>

      {/* Hero */}
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",
        justifyContent:"center",textAlign:"center",padding:"48px 20px 60px",
        background:"radial-gradient(ellipse at 50% 0,rgba(26,155,99,.2) 0,transparent 70%)"}}>
        <div style={{background:"var(--g)",color:"#fff",padding:"5px 16px",borderRadius:20,fontSize:12,
          fontWeight:600,marginBottom:20,display:"inline-flex",alignItems:"center",gap:6}}>
          🆓 FREE 7-Day Trial — No payment required
        </div>
        <h1 style={{fontSize:"clamp(28px,6vw,52px)",fontWeight:800,color:"#fff",lineHeight:1.15,
          marginBottom:14,letterSpacing:"-.5px"}}>
          Master Mathematics<br/>
          <span style={{color:"var(--am2)"}}>the Uganda CBC Way</span>
        </h1>
        <p style={{fontSize:"clamp(14px,2.5vw,17px)",color:"rgba(255,255,255,.65)",
          maxWidth:520,marginBottom:28,lineHeight:1.7}}>
          O-Level & A-Level platform for NCDC syllabus. Powered by{" "}
          <strong style={{color:"var(--am2)"}}>Aluga 2.0 AI</strong> — your personal maths tutor.
          Class discussions, auto-promotion, offline study.
        </p>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",justifyContent:"center",marginBottom:16}}>
          <Btn style={{padding:"12px 28px",fontSize:15}} onClick={onSignup}>Start Free Trial →</Btn>
          <Btn variant="ghost" style={{padding:"12px 24px",fontSize:15,background:"rgba(255,255,255,.08)",
            color:"#fff",borderColor:"rgba(255,255,255,.2)"}} onClick={onGuest}>
            👁 Preview 48h (No account)
          </Btn>
        </div>
        <p style={{fontSize:12,color:"rgba(255,255,255,.3)"}}>Guest preview: view-only · no payment · 48 hours · 5 AI questions</p>
      </div>

      {/* Features grid */}
      <div style={{padding:"40px 16px",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",
        gap:16,maxWidth:1000,margin:"0 auto",width:"100%"}}>
        {[
          {icon:"🤖",t:"Aluga 2.0 AI",d:"Uganda CBC AI tutor. Step-by-step working. Accepts photos of handwritten problems."},
          {icon:"💬",t:"Class Discussion Zones",d:"Per-class discussion groups (max 120). Post questions, photo solutions, Aluga monitors automatically."},
          {icon:"⬆",t:"Auto-Promotion",d:"One-click year transition. All class groups, syllabus context and Aluga update automatically."},
          {icon:"📶",t:"46-Hour Offline",d:"Download notes and videos. Study anywhere for 46 hours without internet."},
          {icon:"🎬",t:"Video Lessons",d:"Concept-focused videos up to 30 min, organised by NCDC topic and term."},
          {icon:"📊",t:"Progress Tracking",d:"Track every topic, assignment score, and Aluga interaction across the term."},
        ].map(f=>(
          <div key={f.t} style={{background:"rgba(255,255,255,.04)",border:"0.5px solid rgba(255,255,255,.08)",
            borderRadius:"var(--r)",padding:20}}>
            <div style={{fontSize:24,marginBottom:10}}>{f.icon}</div>
            <div style={{fontSize:14,fontWeight:600,color:"#fff",marginBottom:5}}>{f.t}</div>
            <div style={{fontSize:13,color:"rgba(255,255,255,.5)",lineHeight:1.6}}>{f.d}</div>
          </div>
        ))}
      </div>

      {/* Plans */}
      <div style={{padding:"40px 16px",textAlign:"center",maxWidth:800,margin:"0 auto",width:"100%"}}>
        <h2 style={{color:"#fff",fontSize:26,fontWeight:700,marginBottom:6}}>Simple, affordable plans</h2>
        <p style={{color:"rgba(255,255,255,.5)",marginBottom:28,fontSize:14}}>Start free for 7 days. Then choose weekly or monthly.</p>
        <div style={{display:"flex",gap:14,justifyContent:"center",flexWrap:"wrap"}}>
          {[
            {name:"Guest",price:"0",period:"48h preview",features:["Browse all topics","5 AI questions","View-only"],cta:"Browse as Guest",fn:onGuest,featured:false,sub:"No account needed"},
            {name:"Monthly",price:"40,000",period:"per month",features:["Everything unlocked","Unlimited AI","Offline downloads","All class discussions","Progress tracking"],cta:"Get Monthly",fn:onSignup,featured:true,sub:"Best value — save 29%"},
            {name:"Weekly",price:"8,000",period:"per week",features:["Full access","200 AI questions","Offline downloads","Class discussions"],cta:"Get Weekly",fn:onSignup,featured:false,sub:"Flexible weekly"},
          ].map(p=>(
            <div key={p.name} style={{background: p.featured?"rgba(26,155,99,.1)":"rgba(255,255,255,.04)",
              border: p.featured?"2px solid var(--g2)":"0.5px solid rgba(255,255,255,.1)",
              borderRadius:"var(--r)",padding:22,minWidth:180,maxWidth:220,textAlign:"left"}}>
              {p.featured&&<div style={{background:"var(--g2)",color:"#fff",fontSize:11,padding:"2px 8px",
                borderRadius:20,display:"inline-block",marginBottom:8}}>Best value</div>}
              <div style={{fontSize:13,color:"rgba(255,255,255,.5)",marginBottom:2}}>{p.name}</div>
              <div style={{fontSize:28,fontWeight:800,color:"#fff"}}>{p.price}</div>
              <div style={{fontSize:12,color:"rgba(255,255,255,.4)",marginBottom:4}}>UGX {p.period}</div>
              <div style={{fontSize:11,color:"var(--am2)",marginBottom:12}}>{p.sub}</div>
              {p.features.map(f=>(
                <div key={f} style={{fontSize:12,color:"rgba(255,255,255,.65)",paddingLeft:14,position:"relative",marginBottom:4}}>
                  <span style={{position:"absolute",left:0,color:"var(--g2)"}}>✓</span>{f}
                </div>
              ))}
              <button onClick={p.fn} style={{marginTop:14,width:"100%",padding:"9px 0",
                background: p.featured?"var(--g2)":"transparent",color: p.featured?"#fff":"rgba(255,255,255,.7)",
                border: p.featured?"none":"1px solid rgba(255,255,255,.25)",
                borderRadius:"var(--rs)",fontSize:13,fontWeight:500,cursor:"pointer"}}>
                {p.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  AUTH SCREEN
// ─────────────────────────────────────────────────────────────────
function AuthScreen({tab,setTab,onBack,onGuest,onSuccess}) {
  const [role,setRole]=useState("");
  const [level,setLevel]=useState("");
  const [cls,setCls]=useState("");
  const [subject,setSubject]=useState("principal");
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [pass,setPass]=useState("");
  const [err,setErr]=useState("");

  const submit = () => {
    if (!name||!email||!pass) { setErr("Please fill all fields."); return; }
    if (pass.length<6) { setErr("Password must be at least 6 characters."); return; }
    if (role==="student" && (!level||!cls)) { setErr("Please select your level and class."); return; }
    const u = {name,email,role:role||"student",level:level||"alevel",class:cls||"s5",
      subject:level==="alevel"?subject:null,plan:"trial",trialStart:Date.now(),
      initials:name.split(" ").slice(0,2).map(n=>n[0]).join("").toUpperCase()};
    LS.set("pi_user",u); onSuccess(u);
  };

  const demoLogin = r => {
    const u = r==="teacher"
      ? {name:"Mr. Ronnie K.",email:"teacher@pi.ac.ug",role:"teacher",plan:"pro",initials:"RK"}
      : {name:"Aisha Nakato",email:"aisha@pi.ac.ug",role:"student",level:"alevel",class:"s5",
         subject:"principal",plan:"trial",trialStart:Date.now(),initials:"AN"};
    LS.set("pi_user",u); onSuccess(u);
  };

  const inp = {background:"var(--surf)",color:"var(--txt)",border:"1.5px solid var(--bdr)",
    borderRadius:"var(--rs)",padding:"10px 14px",fontSize:14,width:"100%",display:"block",marginBottom:12};
  const lbl = {display:"block",fontSize:12,fontWeight:600,color:"var(--txt2)",marginBottom:4,textTransform:"uppercase",letterSpacing:.5};

  return (
    <div style={{minHeight:"100vh",background:"var(--dark)",display:"flex",flexDirection:"column"}}>
      <div style={{padding:"14px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}><PiLogo size={28}/>
          <span style={{color:"#fff",fontSize:16,fontWeight:700}}>π Pi-Mathematics</span></div>
        <button onClick={onBack} style={{background:"none",border:"none",color:"rgba(255,255,255,.6)",cursor:"pointer",fontSize:13}}>← Back</button>
      </div>
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:"16px"}}>
        <div style={{background:"var(--surf)",borderRadius:16,padding:"28px 24px",width:"100%",maxWidth:440,
          boxShadow:"0 20px 60px rgba(0,0,0,.4)"}}>
          <div style={{background:"var(--al)",border:"1.5px solid var(--am2)",borderRadius:"var(--rs)",
            padding:"10px 14px",marginBottom:20,textAlign:"center"}}>
            <div style={{fontSize:14,fontWeight:700,color:"var(--am)"}}>🎉 7 Days FREE</div>
            <div style={{fontSize:12,color:"var(--txt2)"}}>Full access — no credit card needed</div>
          </div>
          <div style={{display:"flex",border:"1.5px solid var(--bdr)",borderRadius:"var(--rs)",overflow:"hidden",marginBottom:20}}>
            {["signup","login"].map(t=>(
              <button key={t} onClick={()=>setTab(t)} style={{flex:1,padding:9,fontSize:14,fontWeight:500,
                background:tab===t?"var(--g)":"transparent",color:tab===t?"#fff":"var(--txt2)",
                border:"none",cursor:"pointer",fontFamily:"inherit"}}>
                {t==="signup"?"Create Account":"Sign In"}
              </button>
            ))}
          </div>

          {tab==="signup" ? (
            <>
              <label style={lbl}>Full Name</label>
              <input style={inp} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Aisha Nakato"/>
              <label style={lbl}>Email</label>
              <input style={inp} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com"/>
              <label style={lbl}>Password</label>
              <input style={inp} type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="At least 6 characters"/>
              <label style={lbl}>I am a</label>
              <select style={{...inp,appearance:"none"}} value={role} onChange={e=>setRole(e.target.value)}>
                <option value="">— Select role —</option>
                <option value="student">Student / Learner</option>
                <option value="teacher">Teacher / Educator</option>
              </select>
              {role==="student"&&<>
                <label style={lbl}>Education Level</label>
                <select style={{...inp,appearance:"none"}} value={level} onChange={e=>{setLevel(e.target.value);setCls("");}}>
                  <option value="">— Select level —</option>
                  <option value="olevel">O-Level (S1 – S4)</option>
                  <option value="alevel">A-Level (S5 – S6)</option>
                </select>
                {level&&<>
                  <label style={lbl}>Class</label>
                  <select style={{...inp,appearance:"none"}} value={cls} onChange={e=>setCls(e.target.value)}>
                    <option value="">— Select class —</option>
                    {level==="olevel"
                      ? ["s1","s2","s3","s4"].map(c=><option key={c} value={c}>{SYLLABUS.olevel.classes[c].label}</option>)
                      : ["s5","s6"].map(c=><option key={c} value={c}>{c==="s5"?"Senior 5":"Senior 6"}</option>)
                    }
                  </select>
                </>}
                {level==="alevel"&&cls&&<>
                  <label style={lbl}>Mathematics Subject</label>
                  <select style={{...inp,appearance:"none"}} value={subject} onChange={e=>setSubject(e.target.value)}>
                    <option value="principal">Principal Mathematics</option>
                    <option value="applied">Applied Mathematics</option>
                    <option value="subsidiary">Subsidiary Mathematics</option>
                  </select>
                  <div style={{fontSize:12,color:"var(--txt3)",marginTop:-8,marginBottom:12}}>
                    Principal = Pure & Further · Applied = Mechanics & Stats · Subsidiary = Non-specialist
                  </div>
                </>}
              </>}
              {err&&<div style={{color:"var(--danger)",fontSize:12,marginBottom:10}}>{err}</div>}
              <Btn full style={{marginBottom:10}} onClick={submit}>Create Account & Start Free Trial</Btn>
            </>
          ):(
            <>
              <label style={lbl}>Email</label>
              <input style={inp} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com"/>
              <label style={lbl}>Password</label>
              <input style={inp} type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="Your password"/>
              {err&&<div style={{color:"var(--danger)",fontSize:12,marginBottom:10}}>{err}</div>}
              <Btn full style={{marginBottom:10}} onClick={()=>{
                const saved=LS.get("pi_user");
                if(saved&&saved.email===email){onSuccess(saved);}
                else setErr("Account not found. Sign up first.");
              }}>Sign In</Btn>
              <Divider/>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                <Btn variant="outline" full onClick={()=>demoLogin("student")}>Demo — Student (S5 A-Level)</Btn>
                <Btn variant="ghost" full onClick={()=>demoLogin("teacher")}>Demo — Teacher</Btn>
                <Btn variant="ghost" full onClick={onGuest} style={{borderColor:"var(--am2)",color:"var(--am)"}}>👁 Browse as Guest (48h)</Btn>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  HELPERS: get topics for user's class
// ─────────────────────────────────────────────────────────────────
function getUserTopics(user) {
  if (!user) return [];
  if (user.level==="olevel") {
    const c = SYLLABUS.olevel.classes[user.class];
    return c ? [{term:"All Topics",topics:c.topics}] : [];
  }
  const subj = SYLLABUS.alevel.subjects[user.subject||"principal"];
  if (!subj) return [];
  const cls = subj.classes[user.class];
  return cls ? cls.terms : [];
}

function getClassLabel(user) {
  if (!user) return "";
  if (user.role==="teacher") return "Teacher";
  if (user.level==="olevel") return SYLLABUS.olevel.classes[user.class]?.label||user.class;
  const subjLabel = {principal:"Principal",applied:"Applied",subsidiary:"Subsidiary"}[user.subject||"principal"];
  return `${user.class==="s5"?"Senior 5":"Senior 6"} ${subjLabel}`;
}

function findTopic(topicId) {
  // search entire syllabus
  const search = (topics) => topics.find(t=>t.id===topicId);
  for (const c of Object.values(SYLLABUS.olevel.classes)) {
    const f = search(c.topics); if (f) return f;
  }
  for (const subj of Object.values(SYLLABUS.alevel.subjects)) {
    for (const cls of Object.values(subj.classes)) {
      for (const term of cls.terms) { const f=search(term.topics); if(f) return f; }
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────
//  DASHBOARD
// ─────────────────────────────────────────────────────────────────
function DashboardPage({user,nav,isGuest,isTeacher,guestLeft,guestHrs}) {
  const trialDays = user?.plan==="trial" ? Math.max(0,7-Math.floor((Date.now()-(user.trialStart||Date.now()))/(24*3600*1000))) : null;
  const clsLabel = getClassLabel(user);

  if (isGuest) return (
    <div className="fade-in">
      <div style={{background:SYLLABUS&&"var(--dark)",background:"var(--dark)",color:"#fff",borderRadius:"var(--r)",padding:20,marginBottom:16}}>
        <div style={{fontSize:20,fontWeight:800,marginBottom:6}}>π Pi-Mathematics CBC Academy</div>
        <div style={{fontSize:13,opacity:.6,marginBottom:16}}>Guest preview — view only — {guestHrs()} hours remaining · {guestLeft()} AI questions left</div>
        <div style={{height:6,background:"rgba(255,255,255,.12)",borderRadius:3,overflow:"hidden",marginBottom:14}}>
          <div style={{height:"100%",background:"var(--am2)",width:`${(parseFloat(guestHrs())/48)*100}%`,borderRadius:3,transition:"width .3s"}}/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
          {[{v:`${guestHrs()}h`,l:"Session left"},{v:`${guestLeft()}/5`,l:"AI questions"},{v:"View Only",l:"Download access"}].map(s=>(
            <div key={s.l} style={{background:"rgba(255,255,255,.07)",borderRadius:"var(--rs)",padding:"10px 12px",textAlign:"center"}}>
              <div style={{fontSize:16,fontWeight:700,color:"var(--am2)"}}>{s.v}</div>
              <div style={{fontSize:11,opacity:.6}}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>
      <Notice type="amber">🔒 Guest access is view-only. Create a free account to unlock downloads, assignments, progress tracking, and unlimited Aluga 2.0 AI.</Notice>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
        <div style={{...s.card,textAlign:"center",border:"2px solid var(--g)"}}>
          <div style={{fontSize:26,marginBottom:6}}>🆓</div>
          <div style={{fontWeight:600,color:"var(--g)",marginBottom:4}}>Free Trial</div>
          <div style={{fontSize:12,color:"var(--txt2)",marginBottom:10}}>7 days full access</div>
          <Btn full sm onClick={()=>alert("Sign up!")}>Create Account →</Btn>
        </div>
        <div style={{...s.card,textAlign:"center"}}>
          <div style={{fontSize:26,marginBottom:6}}>✨</div>
          <div style={{fontWeight:600,marginBottom:4}}>Aluga 2.0</div>
          <div style={{fontSize:12,color:"var(--txt2)",marginBottom:10}}>{guestLeft()} questions free</div>
          <Btn variant="outline" full sm onClick={()=>nav("aluga")}>Ask Now →</Btn>
        </div>
      </div>
      <div style={{fontSize:14,fontWeight:600,marginBottom:10}}>Browse topics</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:8}}>
        {[["S5 Term 1","Equations, Trig"],["S5 Term 2","Calculus, Integration"],["S5 Term 3","Series, Probability"],["S6 Topics","Complex Nos, DEs"]].map(([n,d])=>(
          <div key={n} style={{...s.card,cursor:"pointer"}} onClick={()=>nav("syllabus")}>
            <div style={{fontSize:11,fontWeight:700,color:"var(--g)",marginBottom:2}}>{n}</div>
            <div style={{fontSize:11,color:"var(--txt2)"}}>{d}</div>
          </div>
        ))}
      </div>
    </div>
  );

  if (isTeacher) return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>Teacher Dashboard</h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:16}}>Welcome back, {user?.name?.split(" ")[0]}!</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10,marginBottom:16}}>
        {[{n:47,l:"Subscribers",c:"var(--g)"},{n:23,l:"Videos"},{n:"1.12M",l:"UGX (month)",c:"var(--am2)"},{n:94,l:"AI questions today"}].map(s=>(
          <div key={s.l} style={{background:"var(--surf2)",borderRadius:"var(--rs)",padding:"12px 14px",textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:700,color:s.c||"var(--txt)"}}>{s.n}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
        <Btn full onClick={()=>nav("upload")}>⬆ Upload Content</Btn>
        <Btn variant="outline" full onClick={()=>nav("questions")}>📝 Build Questions</Btn>
        <Btn variant="ghost" full onClick={()=>nav("discuss")}>💬 View Discussions</Btn>
        <Btn variant="ghost" full onClick={()=>nav("promotion")}>⬆ Promote Classes</Btn>
      </div>
      <Notice type="green">📖 New to uploading? See the <strong onClick={()=>nav("content-guide")} style={{cursor:"pointer",textDecoration:"underline"}}>Content Guide</strong> for step-by-step instructions.</Notice>
    </div>
  );

  return (
    <div className="fade-in">
      {trialDays!==null && (
        <Notice type="amber">⏳ <strong>{trialDays} days</strong> left on free trial.
          <button onClick={()=>alert("Upgrade — MTN/Airtel MoMo")} style={{marginLeft:10,background:"var(--am)",color:"#fff",border:"none",padding:"3px 12px",borderRadius:"var(--rs)",fontSize:12,cursor:"pointer"}}>Upgrade</button>
        </Notice>
      )}
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>Welcome back, {user?.name?.split(" ")[0]}! 👋</h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:16}}>{clsLabel} — Uganda CBC Mathematics</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10,marginBottom:16}}>
        {[{n:0,l:"Topics done"},{n:2,l:"Assignments due",c:"var(--am)"},{n:0,l:"AI questions"},{n:0,l:"Offline files"}].map(s=>(
          <div key={s.l} style={{background:"var(--surf2)",borderRadius:"var(--rs)",padding:"12px",textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:700,color:s.c||"var(--g)"}}>{s.n}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10,marginBottom:20}}>
        {[{id:"syllabus",icon:"📚",n:"My Topics",d:"Browse syllabus"},{id:"aluga",icon:"✨",n:"Aluga 2.0",d:"AI math tutor"},
          {id:"discuss",icon:"💬",n:"Discussions",d:"Ask classmates"},{id:"offline",icon:"📶",n:"Offline",d:"Study anywhere"}].map(c=>(
          <div key={c.id} onClick={()=>nav(c.id)} style={{...s.card,cursor:"pointer",transition:"all .15s"}}
            onMouseEnter={e=>e.currentTarget.style.borderColor="var(--g)"}
            onMouseLeave={e=>e.currentTarget.style.borderColor="var(--bdr)"}>
            <div style={{fontSize:22,marginBottom:6}}>{c.icon}</div>
            <div style={{fontSize:13,fontWeight:600}}>{c.n}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{c.d}</div>
          </div>
        ))}
      </div>
      {/* Class summary */}
      <div style={{fontSize:14,fontWeight:600,marginBottom:10}}>Class summary — {clsLabel}</div>
      {user.level==="olevel" && SYLLABUS.olevel.classes[user.class] && (
        <div style={s.card}>
          <p style={{fontSize:13,color:"var(--txt2)",lineHeight:1.7,marginBottom:10}}>
            {SYLLABUS.olevel.classes[user.class].summary}
          </p>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {SYLLABUS.olevel.classes[user.class].topics.map(t=><Tag key={t.id} color="green">{t.name}</Tag>)}
          </div>
        </div>
      )}
      {user.level==="alevel" && (
        <div style={s.card}>
          <p style={{fontSize:13,color:"var(--txt2)",lineHeight:1.7}}>
            {user.class==="s5"
              ? "Senior 5 covers Numerical Concepts, Equations, Coordinate Geometry, Partial Fractions, Trigonometry, and Statistics in Term 1. Term 2 introduces Calculus (Differentiation and Integration). Term 3 covers Series, Probability Distributions, and Error Analysis."
              : "Senior 6 is the UACE year. You study Vectors in 3D, advanced Differentiation and Integration, Complex Numbers, Differential Equations, and Numerical Methods — preparation for UACE Papers 1 and 2."}
          </p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  SYLLABUS PAGE
// ─────────────────────────────────────────────────────────────────
function SyllabusPage({user,nav,isTeacher,dlOffline}) {
  const [open, setOpen] = useState({});
  const terms = isTeacher
    ? SYLLABUS.alevel.subjects.principal.classes.s5.terms
    : getUserTopics(user);
  const isALevel = isTeacher || user?.level==="alevel";

  const toggle = k => setOpen(o=>({...o,[k]:!o[k]}));

  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>
        {isTeacher?"NCDC Syllabus":getClassLabel(user)+" — Topics"}
      </h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:16}}>
        {isTeacher?"All A-Level Principal Mathematics topics":"NCDC aligned · Click any topic to view content"}
      </p>
      {terms.map((termData,ti) => (
        <div key={ti} style={{...s.card,padding:0,overflow:"hidden",marginBottom:12}}>
          <div style={{background:"var(--dark2)",color:"#fff",padding:"12px 16px",display:"flex",
            alignItems:"center",justifyContent:"space-between",cursor:"pointer"}}
            onClick={()=>toggle(ti)}>
            <div>
              <div style={{fontSize:14,fontWeight:600}}>{termData.term}</div>
              <div style={{fontSize:12,opacity:.6,marginTop:2}}>{termData.topics.length} topics · {termData.periods} periods</div>
            </div>
            <span style={{fontSize:18,opacity:.5,transform:open[ti]?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
          </div>
          {(open[ti]===undefined?true:open[ti]) && (
            <div style={{padding:"8px 0"}}>
              {termData.topics.map(topic=>(
                <div key={topic.id} onClick={()=>nav("topic",topic.id)}
                  style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",cursor:"pointer",
                    borderBottom:"0.5px solid var(--bdr)",transition:"background .1s"}}
                  onMouseEnter={e=>e.currentTarget.style.background="var(--gl)"}
                  onMouseLeave={e=>e.currentTarget.style.background=""}>
                  <div style={{width:38,height:38,borderRadius:"var(--rs)",display:"flex",
                    alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0,
                    background:isALevel?"var(--al)":"var(--gl)",color:isALevel?"var(--am)":"var(--g)"}}>
                    {topic.icon}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,color:"var(--txt)"}}>{topic.name}</div>
                    <div style={{fontSize:11,color:"var(--txt2)",marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                      {topic.subtopics.slice(0,2).join(" · ")}
                    </div>
                    <div style={{display:"flex",gap:6,marginTop:4,flexWrap:"wrap"}}>
                      <Tag color={isALevel?"amber":"green"}>{isALevel?"A-Level":"O-Level"}</Tag>
                      <span style={{fontSize:11,color:"var(--txt3)"}}>▶ {topic.res.v} · 📄 {topic.res.n}</span>
                    </div>
                  </div>
                  <div style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                    <span style={{fontSize:11,color:"var(--txt3)"}}>{topic.periods}p</span>
                    <button onClick={e=>{e.stopPropagation();dlOffline(topic.id,topic.name);}}
                      style={{fontSize:11,padding:"3px 8px",background:"var(--surf2)",border:"0.5px solid var(--bdr)",
                        borderRadius:"var(--rs)",cursor:"pointer",color:"var(--txt2)"}}>⬇</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TOPIC DETAIL PAGE
// ─────────────────────────────────────────────────────────────────
function TopicPage({user,nav,activeTopic,dlOffline,isGuest}) {
  const [ctab,setCtab] = useState("videos");
  const topic = findTopic(activeTopic);
  if (!topic) return <div style={{padding:20,color:"var(--txt2)"}}>Topic not found. <button onClick={()=>nav("syllabus")} style={{color:"var(--g)",background:"none",border:"none",cursor:"pointer"}}>← Back</button></div>;

  return (
    <div className="fade-in">
      <div style={{background:"var(--dark)",color:"#fff",borderRadius:"var(--r)",padding:"16px",marginBottom:16}}>
        <button onClick={()=>nav("syllabus")} style={{background:"rgba(255,255,255,.1)",border:"none",
          color:"#fff",padding:"5px 12px",borderRadius:"var(--rs)",cursor:"pointer",fontSize:12,marginBottom:10}}>
          ← Back to Topics
        </button>
        <div style={{fontSize:18,fontWeight:700,marginBottom:4}}>{topic.icon} {topic.name}</div>
        <div style={{fontSize:12,opacity:.6}}>{topic.periods} periods · {topic.subtopics.length} subtopics</div>
      </div>

      <div style={{fontSize:13,fontWeight:600,color:"var(--txt)",marginBottom:8}}>Subtopics</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:8,marginBottom:16}}>
        {topic.subtopics.map((st,i)=>(
          <div key={i} style={{...s.cardSm,display:"flex",gap:8,alignItems:"flex-start"}}>
            <div style={{width:26,height:26,background:"var(--gl)",borderRadius:"var(--rs)",display:"flex",
              alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:"var(--g)",flexShrink:0}}>
              {i+1}
            </div>
            <div style={{fontSize:12,color:"var(--txt)",lineHeight:1.4}}>{st.replace(/^\d+\.\d+\s*/,"")}</div>
          </div>
        ))}
      </div>

      <div style={{display:"flex",borderBottom:"2px solid var(--bdr)",marginBottom:14,overflowX:"auto"}}>
        {[["videos","▶ Videos"],["notes","📄 Notes"],["aluga","✨ Aluga 2.0"]].map(([id,l])=>(
          <button key={id} onClick={()=>setCtab(id)}
            style={{padding:"9px 16px",fontSize:13,fontWeight:500,border:"none",cursor:"pointer",
              background:"transparent",borderBottom:`2px solid ${ctab===id?"var(--g)":"transparent"}`,
              color:ctab===id?"var(--g)":"var(--txt2)",marginBottom:-2,whiteSpace:"nowrap",fontFamily:"inherit"}}>
            {l}
          </button>
        ))}
      </div>

      {ctab==="videos" && Array.from({length:topic.res.v},(_,i)=>(
        <div key={i} style={{...s.card,display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
          <div style={{width:38,height:38,background:"#fff0f0",borderRadius:"var(--rs)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0,color:"#c0392b"}}>▶</div>
          <div style={{flex:1}}>
            <div style={{fontSize:13,fontWeight:500}}>{topic.name} — Part {i+1}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{15+Math.floor(Math.random()*15)} min · Concept-focused</div>
          </div>
          <div style={{display:"flex",gap:6}}>
            <button style={{fontSize:12,padding:"5px 10px",background:"var(--g)",color:"#fff",border:"none",borderRadius:"var(--rs)",cursor:"pointer"}}>Play</button>
            {!isGuest && <button onClick={()=>dlOffline(`${topic.id}_v${i}`,`${topic.name} Part ${i+1}`)} style={{fontSize:12,padding:"5px 8px",background:"var(--surf2)",border:"0.5px solid var(--bdr)",borderRadius:"var(--rs)",cursor:"pointer"}}>⬇</button>}
          </div>
        </div>
      ))}

      {ctab==="notes" && Array.from({length:topic.res.n},(_,i)=>(
        <div key={i} style={{...s.card,display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
          <div style={{width:38,height:38,background:"var(--gl)",borderRadius:"var(--rs)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>📄</div>
          <div style={{flex:1}}>
            <div style={{fontSize:13,fontWeight:500}}>{topic.name} — Notes {i+1}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{4+Math.floor(Math.random()*8)} pages · PDF</div>
          </div>
          <div style={{display:"flex",gap:6}}>
            <button style={{fontSize:12,padding:"5px 10px",background:"var(--surf2)",border:"0.5px solid var(--bdr)",borderRadius:"var(--rs)",cursor:"pointer"}}>View</button>
            {!isGuest && <button onClick={()=>dlOffline(`${topic.id}_n${i}`,`${topic.name} Notes ${i+1}`)} style={{fontSize:12,padding:"5px 8px",background:"var(--surf2)",border:"0.5px solid var(--bdr)",borderRadius:"var(--rs)",cursor:"pointer"}}>⬇</button>}
          </div>
        </div>
      ))}

      {ctab==="aluga" && <AlugaChat topicContext={topic.name}/>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  ALUGA CHAT (reusable component)
// ─────────────────────────────────────────────────────────────────
function AlugaChat({topicContext,isGuest,guestLeft:gl,useGuestQ:ugq}) {
  const [msgs,setMsgs] = useState([{role:"ai",text:`Mwasuze mutya! 👋 I am Aluga 2.0, your personal maths tutor.\n\nI can help you with any topic from the Uganda CBC syllabus.${topicContext?` You are studying **${topicContext}**.`:""} Type a question or tap 📷 to upload a photo of a problem.\n\nTukomereze! (Let us begin!)`,time:"now"}]);
  const [input,setInput] = useState("");
  const [pendingImg,setPendingImg] = useState(null);
  const [loading,setLoading] = useState(false);
  const [hist,setHist] = useState([]);
  const bodyRef = useRef();
  const fileRef = useRef();

  useEffect(()=>{
    if(bodyRef.current) bodyRef.current.scrollTop=bodyRef.current.scrollHeight;
  },[msgs,loading]);

  const send = async () => {
    const txt = input.trim();
    if (!txt&&!pendingImg) return;
    if (isGuest && !ugq?.()) { alert("🔒 You've used all 5 guest AI questions. Create a free account for unlimited Aluga 2.0."); return; }

    const userContent = [];
    if (pendingImg) userContent.push({type:"image",source:{type:"base64",media_type:pendingImg.type,data:pendingImg.b64}});
    if (txt) userContent.push({type:"text",text:txt});
    const msgContent = userContent.length===1&&!pendingImg ? txt : userContent;

    setMsgs(m=>[...m,{role:"user",text:txt||(pendingImg?"[Photo uploaded]":""),img:pendingImg?.src,time:"now"}]);
    setInput(""); setPendingImg(null); setLoading(true);

    const newHist = [...hist,{role:"user",content:msgContent}];
    setHist(newHist);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,
          system:ALUGA_PROMPT+(topicContext?`\n\nThe student is currently studying: ${topicContext}`:""),
          messages:newHist})
      });
      const d = await res.json();
      const reply = d.content?.[0]?.text||"Sorry, I could not process that.";
      setMsgs(m=>[...m,{role:"ai",text:reply,time:"now"}]);
      setHist(h=>[...h,{role:"assistant",content:reply}]);
    } catch {
      setMsgs(m=>[...m,{role:"ai",text:"Network error. Please check your connection.",time:"now"}]);
    }
    setLoading(false);
  };

  const handleImg = e => {
    const f=e.target.files[0]; if(!f) return;
    const r=new FileReader();
    r.onload=ev=>setPendingImg({b64:ev.target.result.split(",")[1],type:f.type,src:ev.target.result});
    r.readAsDataURL(f);
  };

  return (
    <div style={{border:"0.5px solid var(--bdr)",borderRadius:"var(--r)",overflow:"hidden"}}>
      <div style={{background:"var(--dark)",padding:"12px 16px",display:"flex",alignItems:"center",gap:10}}>
        <Avatar initials="π" isAI size={36}/>
        <div>
          <div style={{color:"#fff",fontSize:14,fontWeight:600}}>Aluga 2.0</div>
          <div style={{display:"flex",alignItems:"center",gap:5,color:"rgba(255,255,255,.5)",fontSize:11}}>
            <div style={{width:6,height:6,background:"#4ade80",borderRadius:"50%",animation:"pulse 2s infinite"}}/>
            Pi-Mathematics AI Tutor
          </div>
        </div>
        {isGuest&&<div style={{marginLeft:"auto",fontSize:11,color:"rgba(255,255,255,.4)"}}>{gl?.()} questions left</div>}
      </div>

      {isGuest && (
        <div style={{background:"var(--al)",borderBottom:"1px solid #ffc947",padding:"6px 14px",
          display:"flex",alignItems:"center",gap:8}}>
          <div style={{display:"flex",gap:3}}>
            {[0,1,2,3,4].map(i=><div key={i} style={{width:10,height:10,borderRadius:"50%",
              background:i<(5-(gl?.()??5))?"var(--bdr)":"var(--g)"}}/>)}
          </div>
          <span style={{fontSize:11,color:"var(--am)",fontWeight:500}}>{gl?.()} of 5 questions remaining</span>
          <button onClick={()=>alert("Sign up!")} style={{marginLeft:"auto",background:"var(--am)",color:"#fff",
            border:"none",padding:"3px 10px",borderRadius:20,fontSize:11,cursor:"pointer"}}>Unlock unlimited →</button>
        </div>
      )}

      <div ref={bodyRef} style={{height:360,overflowY:"auto",padding:12,background:"var(--surf2)",
        display:"flex",flexDirection:"column",gap:8}}>
        {msgs.map((m,i)=>(
          <div key={i} style={{display:"flex",flexDirection:"column",
            alignItems:m.role==="user"?"flex-end":"flex-start",gap:3}}>
            {m.img&&<img src={m.img} style={{maxWidth:160,borderRadius:8,marginBottom:4}}/>}
            <div style={{maxWidth:"84%",padding:"9px 13px",borderRadius:12,fontSize:13,lineHeight:1.6,
              background:m.role==="user"?"var(--g)":"var(--surf)",
              color:m.role==="user"?"#fff":"var(--txt)",
              border:m.role==="ai"?"0.5px solid var(--bdr)":"none",
              borderBottomRightRadius:m.role==="user"?4:12,
              borderBottomLeftRadius:m.role==="ai"?4:12,
              whiteSpace:"pre-wrap"}}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{display:"flex",gap:4,padding:"10px 14px",background:"var(--surf)",border:"0.5px solid var(--bdr)",
            borderRadius:"12px 12px 12px 4px",width:"fit-content"}}>
            {[0,1,2].map(i=><div key={i} style={{width:7,height:7,borderRadius:"50%",background:"var(--txt3)",
              animation:`bounce 1.2s ${i*.2}s infinite`}}/>)}
          </div>
        )}
      </div>

      <div style={{background:"var(--surf)",borderTop:"0.5px solid var(--bdr)",padding:10}}>
        {pendingImg&&(
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,padding:"6px 10px",
            background:"var(--surf2)",borderRadius:"var(--rs)"}}>
            <img src={pendingImg.src} style={{width:48,height:48,borderRadius:6,objectFit:"cover"}}/>
            <span style={{fontSize:12,color:"var(--txt2)",flex:1}}>Photo attached</span>
            <button onClick={()=>setPendingImg(null)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--txt3)",fontSize:16}}>✕</button>
          </div>
        )}
        <div style={{display:"flex",gap:8,alignItems:"flex-end"}}>
          <button onClick={()=>isGuest?alert("📷 Photo upload requires an account"):fileRef.current?.click()}
            style={{width:40,height:40,borderRadius:"var(--rs)",background:"var(--surf2)",
              border:"1.5px solid var(--bdr)",cursor:"pointer",fontSize:18,display:"flex",
              alignItems:"center",justifyContent:"center",opacity:isGuest?.6:1,flexShrink:0}}>
            📷
          </button>
          <input type="file" ref={fileRef} accept="image/*" style={{display:"none"}} onChange={handleImg}/>
          <textarea value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
            placeholder={`Ask a maths question${topicContext?" about "+topicContext:""}...`}
            style={{flex:1,padding:"9px 12px",border:"1.5px solid var(--bdr)",borderRadius:"var(--rs)",
              fontSize:13,fontFamily:"inherit",resize:"none",minHeight:40,maxHeight:100,background:"var(--surf)",color:"var(--txt)"}}
            rows={1}/>
          <button onClick={send} disabled={loading}
            style={{width:40,height:40,background:loading?"var(--txt3)":"var(--g)",color:"#fff",border:"none",
              borderRadius:"var(--rs)",cursor:loading?"not-allowed":"pointer",fontSize:18,display:"flex",
              alignItems:"center",justifyContent:"center",flexShrink:0}}>
            {loading?<Spinner/>:"➤"}
          </button>
        </div>
        <div style={{fontSize:11,color:"var(--txt3)",marginTop:5,textAlign:"center"}}>
          {isGuest?"📷 Photo upload — members only":"📷 Upload a photo of any handwritten problem"}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  ALUGA PAGE
// ─────────────────────────────────────────────────────────────────
function AlugaPage({isGuest,guestLeft,useGuestQ}) {
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>Aluga 2.0</h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:14}}>Pi-Mathematics AI Tutor — Uganda CBC</p>
      <AlugaChat isGuest={isGuest} guestLeft={guestLeft} useGuestQ={useGuestQ}/>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  DISCUSSION ZONE
// ─────────────────────────────────────────────────────────────────
const DISC_CLASSES = [
  {id:"s5p",label:"S5 Principal",count:94,max:120},
  {id:"s5a",label:"S5 Applied",count:47,max:120},
  {id:"s6p",label:"S6 Principal",count:88,max:120},
  {id:"s4",label:"S4 O-Level",count:112,max:120},
  {id:"s3",label:"S3 O-Level",count:78,max:120},
];

function DiscussPage({user,isTeacher,isGuest,posts,setPosts}) {
  const defaultClass = isTeacher?"s5p":
    user?.class==="s5"?(user.subject==="applied"?"s5a":"s5p"):
    user?.class==="s6"?"s6p": user?.class==="s4"?"s4":"s3";
  const [activeClass,setActiveClass] = useState(defaultClass);
  const [newText,setNewText] = useState("");
  const [newImg,setNewImg] = useState(null);
  const [openPost,setOpenPost] = useState(null);
  const [replyText,setReplyText] = useState("");
  const [aiLoading,setAiLoading] = useState(false);
  const fileRef = useRef();
  const replyFileRef = useRef();

  const cls = DISC_CLASSES.find(c=>c.id===activeClass);
  const visible = posts.filter(p=>p.classId===activeClass);
  const pct = Math.round((cls?.count/cls?.max)*100);
  const barColor = pct>90?"var(--danger)":pct>75?"var(--am2)":"var(--g)";

  const handleImg = (e,setter) => {
    const f=e.target.files[0]; if(!f) return;
    const r=new FileReader();
    r.onload=ev=>setter(ev.target.result);
    r.readAsDataURL(f);
  };

  const submitPost = () => {
    if(!newText.trim()&&!newImg) return;
    setPosts(ps=>[{id:Date.now(),classId:activeClass,author:user?.name||"You",ini:(user?.initials||"YO"),
      time:"just now",text:newText,img:newImg,likes:0,replies:[],tags:[],open:false,saved:false},...ps]);
    setNewText(""); setNewImg(null);
  };

  const submitReply = async (postId) => {
    if(!replyText.trim()) return;
    const txt=replyText; setReplyText(""); setAiLoading(true);
    setPosts(ps=>ps.map(p=>p.id===postId?{...p,replies:[...p.replies,{author:user?.name||"You",ini:user?.initials||"YO",text:txt,ai:false,time:"just now"}]}:p));
    // Aluga auto-reply
    try {
      const post = posts.find(p=>p.id===postId);
      const prompt = `In a Pi-Mathematics class discussion, a student posted: "${post?.text}". A classmate replied: "${txt}". As Aluga 2.0, add a brief 2-3 sentence mathematical insight, correction, or encouragement. Be concise and precise.`;
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:200,
          system:ALUGA_PROMPT,messages:[{role:"user",content:prompt}]})
      });
      const d = await res.json();
      const aiReply = d.content?.[0]?.text||"";
      if(aiReply) setPosts(ps=>ps.map(p=>p.id===postId?{...p,replies:[...p.replies,{author:"Aluga 2.0",ini:"π",text:aiReply,ai:true,time:"just now"}]}:p));
    } catch {}
    setAiLoading(false);
  };

  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>{isTeacher?"Student Discussions":"Class Discussion"}</h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:12}}>Per-class groups · Max 120 students · Aluga 2.0 auto-monitors</p>

      {/* Class selector */}
      <div style={{display:"flex",gap:6,marginBottom:12,overflowX:"auto",paddingBottom:4}}>
        {DISC_CLASSES.map(c=>(
          <button key={c.id} onClick={()=>setActiveClass(c.id)}
            style={{padding:"6px 12px",borderRadius:20,fontSize:12,fontWeight:500,cursor:"pointer",
              flexShrink:0,background:c.id===activeClass?"var(--g)":"transparent",
              color:c.id===activeClass?"#fff":"var(--txt2)",
              border:c.id===activeClass?"1.5px solid var(--g)":"1.5px solid var(--bdr)"}}>
            {c.label} <span style={{opacity:.7,fontSize:11}}>{c.count}/{c.max}</span>
          </button>
        ))}
      </div>

      {/* Group info */}
      <div style={{background:"var(--gl)",border:"1px solid var(--bdr2)",borderRadius:"var(--rs)",
        padding:"10px 14px",marginBottom:12,display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
        <div>
          <div style={{fontSize:13,fontWeight:600,color:"var(--g)"}}>{cls?.label} Group</div>
          <div style={{fontSize:11,color:"var(--txt2)"}}>Aluga 2.0 monitors & supplements all replies</div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,flexShrink:0}}>
          <div style={{width:56,height:4,background:"var(--bdr)",borderRadius:2,overflow:"hidden"}}>
            <div style={{height:"100%",background:barColor,width:`${pct}%`,borderRadius:2}}/>
          </div>
          <span style={{fontSize:11,color:barColor,fontWeight:500}}>{cls?.count}/{cls?.max}</span>
        </div>
      </div>

      {/* Compose box */}
      {!isGuest && (
        <div style={{...s.card,marginBottom:12}}>
          <div style={{display:"flex",gap:10,alignItems:"flex-start"}}>
            <Avatar initials={user?.initials||"YO"} size={32}/>
            <div style={{flex:1}}>
              <textarea value={newText} onChange={e=>setNewText(e.target.value)}
                placeholder={`Post a question or solution to ${cls?.label}...`}
                style={{...s.input,minHeight:64,resize:"none",fontSize:13}}/>
              {newImg&&<img src={newImg} style={{maxHeight:80,borderRadius:6,marginTop:6,border:"0.5px solid var(--bdr)"}}/>}
              <div style={{display:"flex",gap:8,marginTop:8}}>
                <button onClick={()=>fileRef.current?.click()}
                  style={{fontSize:12,padding:"5px 12px",borderRadius:"var(--rs)",background:"var(--surf2)",
                    border:"1px solid var(--bdr)",cursor:"pointer",color:"var(--txt2)"}}>📷 Photo</button>
                <input type="file" ref={fileRef} accept="image/*" style={{display:"none"}} onChange={e=>handleImg(e,setNewImg)}/>
                <button onClick={submitPost}
                  style={{...s.btnPrimary,...s.btnSm,marginLeft:"auto"}}>Post →</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Posts */}
      {visible.length===0 && (
        <div style={{textAlign:"center",padding:"32px 0",color:"var(--txt3)",fontSize:13}}>
          No posts yet in {cls?.label}. Be the first to ask a question!
        </div>
      )}
      {visible.map(post=>(
        <div key={post.id} style={{...s.card,padding:0,overflow:"hidden",marginBottom:10}}>
          <div style={{padding:"12px 14px 8px"}}>
            <div style={{display:"flex",gap:10,alignItems:"flex-start"}}>
              <Avatar initials={post.ini} size={32}/>
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",marginBottom:4}}>
                  <span style={{fontSize:13,fontWeight:600}}>{post.author}</span>
                  <span style={{fontSize:11,color:"var(--txt3)"}}>{post.time}</span>
                  {post.tags.map(t=><Tag key={t} color="green">{t}</Tag>)}
                </div>
                <p style={{fontSize:13,color:"var(--txt)",lineHeight:1.55,margin:0}}>{post.text}</p>
                {post.img&&<img src={post.img} style={{maxWidth:240,borderRadius:8,marginTop:8,border:"0.5px solid var(--bdr)"}}/>}
              </div>
              <button onClick={()=>setPosts(ps=>ps.map(p=>p.id===post.id?{...p,saved:!p.saved}:p))}
                style={{background:"none",border:"none",cursor:"pointer",fontSize:18,
                  color:post.saved?"var(--am2)":"var(--txt3)",flexShrink:0}}>
                {post.saved?"★":"☆"}
              </button>
            </div>
          </div>
          <div style={{padding:"0 14px 8px",display:"flex",gap:14,alignItems:"center"}}>
            <button onClick={()=>setPosts(ps=>ps.map(p=>p.id===post.id?{...p,likes:p.likes+1}:p))}
              style={{background:"none",border:"none",cursor:"pointer",fontSize:12,color:"var(--txt2)"}}>
              ▲ {post.likes}
            </button>
            <button onClick={()=>setOpenPost(openPost===post.id?null:post.id)}
              style={{background:"none",border:"none",cursor:"pointer",fontSize:12,color:"var(--txt2)"}}>
              💬 {post.replies.length}
            </button>
            <span style={{fontSize:10,color:"var(--txt3)",marginLeft:"auto"}}>→ Aluga training</span>
          </div>
          {openPost===post.id && (
            <div style={{background:"var(--surf2)",borderTop:"0.5px solid var(--bdr)",padding:"10px 14px"}}>
              {post.replies.map((r,i)=>(
                <div key={i} style={{display:"flex",gap:8,marginBottom:8,alignItems:"flex-start"}}>
                  <Avatar initials={r.ini} isAI={r.ai} size={26}/>
                  <div style={{flex:1,background:"var(--surf)",border:`0.5px solid ${r.ai?"var(--gm)":"var(--bdr)"}`,
                    borderRadius:8,padding:"7px 10px"}}>
                    <div style={{fontSize:11,fontWeight:600,color:r.ai?"var(--g)":"var(--txt)",marginBottom:3}}>
                      {r.author}{r.ai&&" (AI)"}
                    </div>
                    <div style={{fontSize:12,color:"var(--txt)",lineHeight:1.55,whiteSpace:"pre-wrap",fontFamily:"monospace"}}>{r.text}</div>
                  </div>
                </div>
              ))}
              {aiLoading&&(
                <div style={{display:"flex",gap:4,padding:"8px 10px",background:"var(--surf)",border:"0.5px solid var(--bdr)",borderRadius:"8px 8px 8px 3px",width:"fit-content",marginBottom:8}}>
                  {[0,1,2].map(i=><div key={i} style={{width:6,height:6,borderRadius:"50%",background:"var(--txt3)",animation:`bounce 1.2s ${i*.2}s infinite`}}/>)}
                </div>
              )}
              {!isGuest && (
                <div style={{display:"flex",gap:8,marginTop:4,alignItems:"flex-end"}}>
                  <textarea value={replyText} onChange={e=>setReplyText(e.target.value)}
                    placeholder="Write a reply or solution..."
                    style={{flex:1,border:"1px solid var(--bdr)",borderRadius:"var(--rs)",padding:"7px 10px",
                      fontSize:12,fontFamily:"inherit",resize:"none",minHeight:40,background:"var(--surf)",color:"var(--txt)"}}/>
                  <button onClick={()=>submitReply(post.id)}
                    style={{...s.btnPrimary,padding:"7px 12px",fontSize:12}}>Send</button>
                </div>
              )}
              <div style={{fontSize:10,color:"var(--txt3)",marginTop:6}}>Aluga 2.0 will automatically add a mathematical insight to all replies</div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  ASSIGNMENTS
// ─────────────────────────────────────────────────────────────────
function AssignmentsPage() {
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>Assignments</h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:14}}>Complete and submit before the due date.</p>
      <Notice type="amber">📌 2 assignments due this week.</Notice>
      {[{t:"Algebra Assignment 2 — Simultaneous Equations",m:"10 questions · 45 min",due:"Due 20 Mar",status:"not-started",color:"var(--danger)"},
        {t:"Trigonometry Test — S5 Term 1",m:"15 questions · 1h 30min",due:"Due 18 Mar",status:"in-progress",color:"var(--am)"},
        {t:"Sets & Functions Assignment 1",m:"10 questions · Submitted · 18/20",due:"Submitted",status:"done",color:"var(--g)"},
      ].map((a,i)=>(
        <div key={i} style={{...s.card,display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
          <div style={{width:36,height:36,background:a.status==="done"?"var(--gl)":"var(--al)",
            borderRadius:"var(--rs)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>
            {a.status==="done"?"✓":"📝"}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13,fontWeight:600,marginBottom:2}}>{a.t}</div>
            <div style={{fontSize:11,color:"var(--txt2)"}}>{a.m}</div>
            <div style={{marginTop:4}}><Tag color={a.status==="done"?"green":a.status==="in-progress"?"amber":"red"}>{a.due}</Tag></div>
          </div>
          <button style={{...s.btnPrimary,...s.btnSm,flexShrink:0}} onClick={()=>alert("Opening assignment...")}>
            {a.status==="not-started"?"Start":a.status==="in-progress"?"Continue":"View"}
          </button>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  OFFLINE DOWNLOADS
// ─────────────────────────────────────────────────────────────────
function OfflinePage({isGuest,offlineItems,dlOffline}) {
  if (isGuest) return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>Offline Downloads</h1>
      <div style={{...s.card,textAlign:"center",border:"2px dashed #ffc947",background:"var(--al)",padding:28}}>
        <div style={{fontSize:32,marginBottom:10}}>🔒</div>
        <div style={{fontSize:15,fontWeight:700,color:"var(--am)",marginBottom:6}}>Members Only</div>
        <div style={{fontSize:13,color:"var(--txt2)",marginBottom:16,lineHeight:1.6}}>Offline downloads require a Pi-Mathematics account. Create your free 7-day trial.</div>
        <Btn onClick={()=>alert("Sign up!")}>Create Free Account →</Btn>
      </div>
    </div>
  );

  const active = offlineItems.filter(i=>Date.now()<i.expires);
  const totalH = active.reduce((s,i)=>s+Math.max(0,(i.expires-Date.now())/3600000),0);

  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>Offline Downloads</h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:14}}>Study for up to 46 hours without internet.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:16}}>
        {[{v:active.length,l:"Saved files"},{v:`${Math.floor(totalH)}h`,l:"Total time"},{v:"46h",l:"Max per file"}].map(s=>(
          <div key={s.l} style={{background:"var(--surf2)",borderRadius:"var(--rs)",padding:"10px",textAlign:"center"}}>
            <div style={{fontSize:20,fontWeight:700,color:"var(--g)"}}>{s.v}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>
      {active.length===0 && <Notice type="blue">📶 No files saved yet. Go to any topic and tap ⬇ to save for offline.</Notice>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10,marginBottom:16}}>
        {active.map(item=>{
          const h = Math.max(0,(item.expires-Date.now())/3600000);
          const pct = Math.min(100,(h/46)*100);
          return (
            <div key={item.id} style={s.card}>
              <div style={{fontSize:22,marginBottom:6}}>📁</div>
              <div style={{fontSize:13,fontWeight:600,marginBottom:2}}>{item.name}</div>
              <div style={{fontSize:11,color:"var(--txt2)",marginBottom:6}}>{new Date(item.at).toLocaleDateString()}</div>
              <div style={{height:4,background:"var(--al)",borderRadius:2,overflow:"hidden",marginBottom:4}}>
                <div style={{height:"100%",background:"var(--am2)",width:`${pct}%`,borderRadius:2}}/>
              </div>
              <div style={{fontSize:11,color:"var(--am)",fontWeight:500}}>⏳ {h.toFixed(0)}h left</div>
              <button onClick={()=>dlOffline(item.id,item.name)}
                style={{...s.btnGhost,...s.btnSm,marginTop:8,width:"100%",justifyContent:"center"}}>↺ Renew</button>
            </div>
          );
        })}
      </div>
      <div style={{fontSize:13,fontWeight:600,marginBottom:8}}>Quick save topics</div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        {[["s5t1","Numerical Concepts"],["s5t5","Trigonometry"],["s5t9","Differentiation 1"],["s5t10","Integration 1"],["s6t9","Complex Numbers"],["s6t2","Differentiation 2"]].map(([id,n])=>(
          <button key={id} onClick={()=>dlOffline(id,n)}
            style={{...s.btnOutline,...s.btnSm}}>⬇ {n}</button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  PROGRESS
// ─────────────────────────────────────────────────────────────────
function ProgressPage({user}) {
  const terms = getUserTopics(user);
  const allTopics = terms.flatMap(t=>t.topics);
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>My Progress</h1>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10,marginBottom:14}}>
        {[{v:"0%",l:"Syllabus progress"},{v:1,l:"Assignments done"},{v:"90%",l:"Best score"},{v:0,l:"Topics mastered"}].map(s=>(
          <div key={s.l} style={{background:"var(--surf2)",borderRadius:"var(--rs)",padding:"12px",textAlign:"center"}}>
            <div style={{fontSize:20,fontWeight:700,color:"var(--g)"}}>{s.v}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>
      <Notice type="blue">📊 Progress tracking activates as you complete topics and submit assignments.</Notice>
      <div style={s.card}>
        <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>Topic progress — {getClassLabel(user)}</div>
        {allTopics.slice(0,8).map(t=>(
          <div key={t.id} style={{marginBottom:8}}>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
              <span>{t.icon} {t.name}</span><span style={{color:"var(--txt3)"}}>0%</span>
            </div>
            <div style={{height:4,background:"var(--bdr)",borderRadius:2,overflow:"hidden"}}>
              <div style={{height:"100%",background:"var(--g2)",width:"0%",borderRadius:2}}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  PROFILE
// ─────────────────────────────────────────────────────────────────
function ProfilePage({user,isGuest,guestHrs,guestLeft,logout}) {
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>My Account</h1>
      <div style={{...s.card,textAlign:"center",marginBottom:14}}>
        <Avatar initials={user?.initials||"?"} isAI={isGuest} size={64} style={{margin:"0 auto 10px"}}/>
        <div style={{fontSize:16,fontWeight:700}}>{isGuest?"Guest Preview":user?.name}</div>
        <div style={{fontSize:13,color:"var(--txt2)",marginBottom:8}}>{user?.email||""}</div>
        <Tag color={user?.plan==="trial"?"amber":"green"}>{isGuest?"👁 Guest":user?.plan==="trial"?"Free Trial":user?.plan||"Active"}</Tag>
        {isGuest&&<div style={{marginTop:8,fontSize:12,color:"var(--am)"}}>⏳ {guestHrs()} hours · {guestLeft()} AI questions left</div>}
      </div>
      {!isGuest&&user?.level&&(
        <div style={{...s.cardSm,marginBottom:14}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[["Level",user.level==="olevel"?"O-Level":"A-Level"],["Class",getClassLabel(user)],user.subject&&["Subject",{principal:"Principal",applied:"Applied",subsidiary:"Subsidiary"}[user.subject]]].filter(Boolean).map(([k,v])=>(
              <div key={k}><div style={{fontSize:11,color:"var(--txt3)",marginBottom:2}}>{k}</div><div style={{fontSize:13,fontWeight:600}}>{v}</div></div>
            ))}
          </div>
        </div>
      )}
      {!isGuest&&<Btn full style={{marginBottom:8}} onClick={()=>alert("Upgrade: MTN/Airtel MoMo payment coming soon!")}>⬆ Upgrade Plan — 40,000 UGX/month</Btn>}
      {isGuest&&<Btn full style={{marginBottom:8}} onClick={()=>alert("Sign up!")}>🆓 Create Free Account</Btn>}
      <Btn variant="ghost" full onClick={logout}>Sign Out</Btn>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TEACHER: UPLOAD
// ─────────────────────────────────────────────────────────────────
function UploadPage() {
  const [done,setDone]=useState(false);
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>Upload Content</h1>
      {done&&<Notice type="green">✅ Content uploaded successfully!</Notice>}
      <div style={{display:"grid",gridTemplateColumns:"1fr",gap:14}}>
        <div style={s.card}>
          {[["Content Type",["Video Lesson","Notes / PDF","Assignment","Past Paper"]],
            ["CBC Level",["O-Level (S1–S4)","A-Level — Principal","A-Level — Applied","A-Level — Subsidiary"]],
            ["Class",["S1","S2","S3","S4","S5","S6"]],
            ["Topic",["Numerical Concepts","Equations & Inequalities","Trigonometry","Differentiation 1","Integration 1","Complex Numbers","Other"]],
          ].map(([label,opts])=>(
            <div key={label} style={{marginBottom:12}}>
              <div style={{fontSize:12,fontWeight:600,color:"var(--txt2)",marginBottom:5,textTransform:"uppercase",letterSpacing:.5}}>{label}</div>
              <select style={{...s.input,appearance:"none"}}>
                {opts.map(o=><option key={o}>{o}</option>)}
              </select>
            </div>
          ))}
          {[["Title","e.g. Trigonometry — Compound Angles (Part 1)"],["Description","What does this lesson cover?"],["Video URL (YouTube/Vimeo)","https://youtube.com/watch?v=..."]].map(([l,p])=>(
            <div key={l} style={{marginBottom:12}}>
              <div style={{fontSize:12,fontWeight:600,color:"var(--txt2)",marginBottom:5,textTransform:"uppercase",letterSpacing:.5}}>{l}</div>
              <input style={s.input} placeholder={p}/>
            </div>
          ))}
          <div style={{border:"2px dashed var(--bdr2)",borderRadius:"var(--r)",padding:20,textAlign:"center",cursor:"pointer",marginBottom:12}}
            onClick={()=>document.getElementById("tf").click()}>
            <div style={{fontSize:28,marginBottom:6}}>📁</div>
            <div style={{fontSize:13,color:"var(--txt2)"}}>Click to upload file (PDF, Word, Image — max 50MB)</div>
            <input type="file" id="tf" style={{display:"none"}} multiple accept=".pdf,.doc,.docx,.jpg,.png"/>
          </div>
          <Btn full onClick={()=>setDone(true)}>⬆ Upload Content</Btn>
        </div>
        <div>
          <div style={{fontSize:13,fontWeight:600,marginBottom:8}}>Recent uploads</div>
          {[{t:"Quadratic Equations — Factorisation",m:"Video · S5 T1 · 24 min",ic:"ci-v"},
            {t:"Trigonometry Notes S5",m:"Notes · PDF · 8 pages",ic:"ci-n"},
            {t:"Integration 1 — Part 2",m:"Video · S5 T2 · 28 min",ic:"ci-v"},
            {t:"Algebra Assignment 2",m:"Assignment · 10 Qs",ic:"ci-a"},
          ].map((c,i)=>(
            <div key={i} style={{...s.cardSm,display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
              <div style={{width:34,height:34,borderRadius:"var(--rs)",display:"flex",alignItems:"center",justifyContent:"center",
                background:c.ic==="ci-v"?"#fff0f0":c.ic==="ci-n"?"var(--gl)":"var(--al)",fontSize:16}}>
                {c.ic==="ci-v"?"▶":c.ic==="ci-n"?"📄":"📝"}
              </div>
              <div style={{flex:1}}><div style={{fontSize:13,fontWeight:500}}>{c.t}</div><div style={{fontSize:11,color:"var(--txt2)"}}>{c.m}</div></div>
              <button style={{...s.btnGhost,...s.btnSm}}>Edit</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TEACHER: QUESTION BUILDER
// ─────────────────────────────────────────────────────────────────
function QuestionBuilderPage({questions,setQuestions}) {
  const [qText,setQText]=useState("");
  const [marks,setMarks]=useState("4");
  const addQ = () => {
    if(!qText.trim()) return;
    setQuestions(qs=>[...qs,{text:qText,marks:parseInt(marks)||4}]);
    setQText("");
  };
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>Question Builder</h1>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <div style={s.card}>
          <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>Paper details</div>
          {[["Paper Title","e.g. Algebra & Equations — S5 T1 Test"],["Level","S5 Principal"],["Time Allowed","1 hour 30 minutes"]].map(([l,p])=>(
            <div key={l} style={{marginBottom:10}}>
              <div style={{fontSize:11,fontWeight:600,color:"var(--txt2)",marginBottom:4,textTransform:"uppercase",letterSpacing:.5}}>{l}</div>
              <input style={{...s.input,fontSize:13}} placeholder={p}/>
            </div>
          ))}
          <div style={{marginBottom:10}}>
            <div style={{fontSize:11,fontWeight:600,color:"var(--txt2)",marginBottom:4,textTransform:"uppercase",letterSpacing:.5}}>Add Question</div>
            <textarea style={{...s.input,minHeight:72,resize:"none",fontSize:13}} value={qText}
              onChange={e=>setQText(e.target.value)} placeholder="Type question text here..."/>
          </div>
          <div style={{display:"flex",gap:8,marginBottom:10}}>
            <div style={{flex:1}}>
              <div style={{fontSize:11,fontWeight:600,color:"var(--txt2)",marginBottom:4,textTransform:"uppercase",letterSpacing:.5}}>Marks</div>
              <input type="number" min="1" max="20" value={marks} onChange={e=>setMarks(e.target.value)} style={{...s.input,fontSize:13}}/>
            </div>
            <div style={{display:"flex",alignItems:"flex-end"}}>
              <Btn onClick={addQ}>+ Add</Btn>
            </div>
          </div>
        </div>
        <div>
          <div style={{fontSize:13,fontWeight:600,marginBottom:8}}>Questions ({questions.length})</div>
          {questions.map((q,i)=>(
            <div key={i} style={{...s.cardSm,marginBottom:8}}>
              <div style={{fontSize:11,fontWeight:600,color:"var(--g)",marginBottom:4}}>Q{i+1} · {q.marks} marks</div>
              <div style={{fontSize:13,color:"var(--txt)",lineHeight:1.5}}>{q.text}</div>
            </div>
          ))}
          <div style={{display:"flex",gap:8,marginTop:10}}>
            <Btn full onClick={()=>alert("Paper exported as PDF!")}>📥 Export PDF</Btn>
            <Btn variant="outline" onClick={()=>alert("Saved!")}>💾</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TEACHER: AUTO-PROMOTION
// ─────────────────────────────────────────────────────────────────
function PromotionPage({promoStates,setPromoStates}) {
  const [running,setRunning]=useState(false);
  const [done,setDone]=useState(promoStates.every(s=>s==="done"));
  const [year,setYear]=useState(2025);

  const run = async () => {
    setRunning(true);
    for(let i=0;i<PROMO_DATA.length;i++){
      await new Promise(r=>setTimeout(r,600));
      setPromoStates(s=>{const n=[...s];n[i]="done";return n;});
    }
    setRunning(false);setDone(true);setYear(y=>y+1);
  };

  const reset = () => { setPromoStates(PROMO_DATA.map(()=>"pending")); setDone(false); setYear(2025); };

  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>Auto-Promotion</h1>
      <div style={{background:"var(--dark)",color:"#fff",borderRadius:"var(--r)",padding:18,marginBottom:14}}>
        <div style={{fontSize:15,fontWeight:600,marginBottom:6}}>Academic Year Transition</div>
        <div style={{fontSize:13,opacity:.6,marginBottom:14}}>
          Current: <strong style={{color:"var(--am2)"}}>{year}</strong> → New: <strong style={{color:"#4ade80"}}>{year+1}</strong>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <Btn onClick={run} style={{background:done?"#4ade80":running?"#6b7280":"var(--g2)",color:"#fff",border:"none"}} disabled={running||done}>
            {done?"✓ Promotion Complete":running?"Running...":"Run Auto-Promotion →"}
          </Btn>
          {done&&<Btn variant="ghost" style={{color:"rgba(255,255,255,.7)",borderColor:"rgba(255,255,255,.2)"}} onClick={reset}>Reset</Btn>}
        </div>
      </div>
      {done&&<Notice type="green">✓ All students promoted. Class groups updated. Aluga 2.0 loaded new syllabus context. Discussion zones refreshed.</Notice>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:8,marginBottom:14}}>
        {[["👥","Groups updated"],["📚","Syllabus refreshed"],["📊","Progress archived"],["⏳","Cache cleared"]].map(([ic,l])=>(
          <div key={l} style={{...s.cardSm,textAlign:"center"}}>
            <div style={{fontSize:20,marginBottom:4}}>{ic}</div>
            <div style={{fontSize:12,fontWeight:500}}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{...s.card,padding:0,overflow:"hidden"}}>
        <div style={{padding:"10px 14px",borderBottom:"0.5px solid var(--bdr)",fontSize:13,fontWeight:600}}>Promotion schedule</div>
        {PROMO_DATA.map((row,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",padding:"11px 14px",
            borderBottom:i<PROMO_DATA.length-1?"0.5px solid var(--bdr)":"none",
            background:promoStates[i]==="done"?"#f0fdf4":"var(--surf)"}}>
            <div style={{flex:1,fontSize:13}}>
              <strong>{row.from}</strong><span style={{color:"var(--txt3)",margin:"0 8px"}}>→</span><strong style={{color:"var(--g)"}}>{row.to}</strong>
            </div>
            <div style={{fontSize:12,color:"var(--txt2)",marginRight:12}}>{row.n} students</div>
            {promoStates[i]==="done"
              ? <Tag color="green">✓ Promoted</Tag>
              : <span style={{fontSize:11,color:"var(--txt3)",padding:"2px 8px",border:"1px dashed var(--bdr)",borderRadius:20}}>Pending</span>}
          </div>
        ))}
      </div>
      <div style={{marginTop:12}}>
        <Notice type="amber">ℹ S4→S5 requires teacher to assign track (Principal / Applied / Subsidiary). S6 graduates are archived. New S1 intake registered manually.</Notice>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TEACHER: TRAINING DATA
// ─────────────────────────────────────────────────────────────────
function TrainingPage({trainingData,setTrainingData}) {
  const [syncing,setSyncing]=useState(false);
  const [synced,setSynced]=useState(false);
  const approved = trainingData.filter(s=>s.status==="approved");
  const review = trainingData.filter(s=>s.status==="review");
  const approve = id => setTrainingData(d=>d.map(s=>s.id===id?{...s,status:"approved"}:s));
  const reject = id => setTrainingData(d=>d.filter(s=>s.id!==id));
  const sync = async () => { setSyncing(true); await new Promise(r=>setTimeout(r,2200)); setSyncing(false); setSynced(true); };

  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>Aluga 2.0 Training Data</h1>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:14}}>
        {[{v:trainingData.length,l:"Total Q&A",c:"var(--g)"},{v:approved.length,l:"Approved",c:"var(--info)"},
          {v:review.length,l:"Needs review",c:"var(--am)"},{v:"91%",l:"Avg quality",c:"var(--g2)"}].map(s=>(
          <div key={s.l} style={{background:"var(--surf2)",borderRadius:"var(--rs)",padding:"10px",textAlign:"center"}}>
            <div style={{fontSize:20,fontWeight:700,color:s.c}}>{s.v}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* RAG pipeline */}
      <div style={{...s.card,marginBottom:14}}>
        <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>RAG pipeline — how Aluga learns</div>
        <div style={{display:"flex",alignItems:"center",gap:4,flexWrap:"wrap",gap:6}}>
          {[["Student Q&A","var(--gl)","var(--g)"],["Teacher notes","var(--al)","var(--am)"],
            ["Quality review","var(--infol)","var(--info)"],["Supabase pgvector","#f3f0ff","#5b21b6"],
            ["Aluga answers","var(--gl)","var(--g)"]].map(([l,bg,c],i,a)=>(
            <>
              <div key={l} style={{background:bg,color:c,padding:"6px 10px",borderRadius:"var(--rs)",fontSize:11,textAlign:"center",lineHeight:1.4}}>{l}</div>
              {i<a.length-1&&<span key={`a${i}`} style={{color:"var(--txt3)",fontSize:14}}>→</span>}
            </>
          ))}
        </div>
        <div style={{fontSize:11,color:"var(--txt3)",marginTop:8}}>Every approved Q&A is chunked, embedded, and stored in Supabase pgvector. Aluga searches this before every student answer.</div>
      </div>

      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
        <Btn onClick={sync} style={{background:synced?"#4ade80":syncing?"#6b7280":"var(--g)",color:"#fff",border:"none"}}
          disabled={syncing||synced}>
          {synced?"✓ Synced to Aluga 2.0":syncing?"Embedding vectors...":"Sync Approved → Aluga 2.0 →"}
        </Btn>
      </div>

      {trainingData.map(s=>(
        <div key={s.id} style={{...s.card,border:`0.5px solid ${s.status==="review"?"#fbbf24":"var(--bdr)"}`,marginBottom:10}}>
          <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",gap:6,marginBottom:6,flexWrap:"wrap"}}>
                <Tag color="green">{s.src}</Tag>
                <Tag color="blue">{s.cls}</Tag>
                <span style={{fontSize:11,fontWeight:500,color:s.qual>85?"#059669":s.qual>70?"#d97706":"#dc2626"}}>Quality: {s.qual}%</span>
              </div>
              <div style={{fontSize:13,fontWeight:500,marginBottom:4}}>Q: {s.q}</div>
              <div style={{fontSize:12,fontFamily:"monospace",background:"var(--surf2)",padding:"5px 8px",borderRadius:6,lineHeight:1.5}}>A: {s.a}</div>
            </div>
            <div style={{flexShrink:0,display:"flex",flexDirection:"column",gap:5}}>
              {s.status==="review"
                ? <><button onClick={()=>approve(s.id)} style={{padding:"4px 10px",fontSize:11,background:"var(--g2)",color:"#fff",border:"none",borderRadius:6,cursor:"pointer"}}>Approve</button>
                    <button onClick={()=>reject(s.id)} style={{padding:"4px 10px",fontSize:11,background:"var(--danger)",color:"#fff",border:"none",borderRadius:6,cursor:"pointer"}}>Reject</button></>
                : <Tag color="green">✓</Tag>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TEACHER: ALUGA CONFIG
// ─────────────────────────────────────────────────────────────────
function AlugaConfigPage() {
  const [prompt,setPrompt]=useState(ALUGA_PROMPT);
  const [saved,setSaved]=useState(false);
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>Aluga 2.0 Configuration</h1>
      <Notice type="green">✨ Edit the system prompt below to shape how Aluga teaches your students — your methods, language, and style.</Notice>
      <div style={s.card}>
        <div style={{fontSize:12,fontWeight:600,color:"var(--txt2)",marginBottom:6,textTransform:"uppercase",letterSpacing:.5}}>Teaching Prompt</div>
        <textarea value={prompt} onChange={e=>setPrompt(e.target.value)}
          style={{...s.input,minHeight:200,fontSize:12,lineHeight:1.6,fontFamily:"monospace",resize:"vertical"}}/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:12}}>
          <div>
            <div style={{fontSize:11,fontWeight:600,color:"var(--txt2)",marginBottom:4,textTransform:"uppercase",letterSpacing:.5}}>Topics to focus on</div>
            <input style={{...s.input,fontSize:13}} defaultValue="Algebra, Trigonometry, Calculus, Complex Numbers"/>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:600,color:"var(--txt2)",marginBottom:4,textTransform:"uppercase",letterSpacing:.5}}>Restrict to subject</div>
            <select style={{...s.input,appearance:"none",fontSize:13}}><option>Mathematics only</option><option>STEM subjects</option></select>
          </div>
        </div>
        {saved&&<Notice type="green" style={{marginTop:10,marginBottom:0}}>✅ Configuration saved!</Notice>}
        <Btn style={{marginTop:12}} onClick={()=>{setSaved(true);setTimeout(()=>setSaved(false),2500);}}>Save Configuration</Btn>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TEACHER: SUBSCRIBERS
// ─────────────────────────────────────────────────────────────────
function SubscribersPage() {
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:14}}>Subscribers</h1>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8,marginBottom:14}}>
        {[{v:47,l:"Total subscribers",c:"var(--g)"},{v:"1,124,000",l:"UGX this month",c:"var(--am2)"},{v:31,l:"Monthly"},{v:16,l:"Weekly"}].map(s=>(
          <div key={s.l} style={{background:"var(--surf2)",borderRadius:"var(--rs)",padding:12,textAlign:"center"}}>
            <div style={{fontSize:20,fontWeight:700,color:s.c||"var(--txt)"}}>{s.v}</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>
      {[{n:"Aisha Nakato",i:"AN",p:"Monthly",c:"S5 A-Level",s:"active",r:"Renews Mar 28"},
        {n:"Joshua Mugisha",i:"JM",p:"Weekly",c:"S5 A-Level",s:"active",r:"Renews Mar 19"},
        {n:"Patricia Nakato",i:"PN",p:"Monthly",c:"S2 O-Level",s:"expiring",r:"Expires today"},
        {n:"David Ssemakula",i:"DS",p:"Monthly",c:"S4 O-Level",s:"active",r:"Renews Apr 2"},
        {n:"Grace Akello",i:"GA",p:"Trial",c:"S6 A-Level",s:"trial",r:"4 days left"},
      ].map((sub,i)=>(
        <div key={i} style={{...s.cardSm,display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
          <Avatar initials={sub.i} size={32}/>
          <div style={{flex:1}}><div style={{fontSize:13,fontWeight:500}}>{sub.n}</div><div style={{fontSize:11,color:"var(--txt2)"}}>{sub.p} · {sub.c} · {sub.r}</div></div>
          <Tag color={sub.s==="active"?"green":sub.s==="expiring"?"amber":"blue"}>{sub.s==="active"?"Active":sub.s==="expiring"?"Expiring":"Trial"}</Tag>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  TEACHER: CONTENT GUIDE
// ─────────────────────────────────────────────────────────────────
function ContentGuidePage() {
  return (
    <div className="fade-in">
      <h1 style={{fontSize:20,fontWeight:700,marginBottom:2}}>How to Add Content</h1>
      <p style={{color:"var(--txt2)",fontSize:13,marginBottom:14}}>Step-by-step guide for populating Pi-Mathematics CBC Academy.</p>

      {[{n:"1",c:G2,title:"Content types available",body:[
        ["▶ Video Lesson","Record on phone → upload to YouTube Unlisted → paste link. Max 30 minutes."],
        ["📄 Notes / PDF","Type in Word → export PDF, or scan handwritten notes with CamScanner. Max 50MB."],
        ["📝 Assignment","Build in Question Builder → assign to class with due date."],
        ["📋 Past Paper","UACE / UCE past papers uploaded as PDF. Students view inside the platform."],
      ]},
      {n:"2",c:"var(--info)",title:"Upload form fields",body:[
        ["Content Type","Video, Notes, Assignment, or Past Paper"],
        ["Level & Class","O-Level S1–S4 or A-Level S5/S6"],
        ["Topic","Pick from NCDC syllabus dropdown"],
        ["Title","e.g. S5-T1-Trig-CompoundAngles-Part1"],
        ["Video URL","Paste YouTube or Vimeo link"],
        ["File Upload","Click upload zone and select your PDF"],
      ]},
      {n:"3",c:"var(--am2)",title:"Training Aluga 2.0",body:[
        ["System Prompt","Write your teaching methods, steps, and language in Aluga Config"],
        ["Discussion Data","Approve student Q&A pairs in Training Data → auto-embedded in Supabase Vector"],
        ["RAG, not fine-tuning","Aluga searches your data before every answer — no GPU needed"],
        ["Phone workflow","Record → photo notes → voice → type Q&A → approve in Training panel"],
      ]},
      {n:"4",c:G,title:"Naming convention",body:[
        ["Good","S5-T1-Trig-CompoundAngles-Part1.pdf"],
        ["Good","S6-T1-Vectors3D-Introduction.pdf"],
        ["Avoid","notes.pdf (too vague)"],
        ["Format","[Class]-[Term]-[Topic]-[Subtopic]-[Part].[ext]"],
      ]},
      ].map(section=>(
        <div key={section.n} style={{...s.card,borderLeft:`4px solid ${section.c}`,marginBottom:12}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
            <div style={{width:30,height:30,borderRadius:"50%",background:section.c,color:"#fff",
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,flexShrink:0}}>
              {section.n}
            </div>
            <div style={{fontSize:14,fontWeight:600}}>{section.title}</div>
          </div>
          {section.body.map(([k,v])=>(
            <div key={k} style={{display:"flex",gap:8,marginBottom:6,alignItems:"flex-start"}}>
              <span style={{color:section.c,fontWeight:600,flexShrink:0,fontSize:12}}>{k}</span>
              <span style={{fontSize:13,color:"var(--txt2)",lineHeight:1.5}}>— {v}</span>
            </div>
          ))}
        </div>
      ))}

      {/* NCDC quick ref */}
      <div style={s.card}>
        <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>NCDC Syllabus quick reference (S5 Principal)</div>
        {[["T1",["Numerical Concepts (10p)","Equations & Inequalities (26p)","Coordinate Geometry 1 (12p)","Partial Fractions (8p)","Trigonometry (25p)","Descriptive Statistics (15p)"]],
          ["T2",["Correlation & Scatter (8p)","Dynamics 1 (20p)","Differentiation 1 (20p)","Integration 1 (22p)","Permutations & Combinations (10p)"]],
          ["T3",["Series (20p)","Random Variables (10p)","Probability Distributions (30p)","Error Analysis (16p)"]],
        ].map(([t,topics])=>(
          <div key={t} style={{marginBottom:10}}>
            <div style={{fontSize:11,fontWeight:700,color:"var(--txt3)",textTransform:"uppercase",marginBottom:4}}>S5 {t==="T1"?"Term 1":t==="T2"?"Term 2":"Term 3"}</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
              {topics.map(tp=><Tag key={tp} color="green">{tp}</Tag>)}
            </div>
          </div>
        ))}
      </div>

      <div style={{background:"var(--dark)",borderRadius:"var(--r)",padding:16,marginTop:12}}>
        <div style={{fontSize:14,fontWeight:600,color:"#fff",marginBottom:10}}>Checklist</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
          {["☐ Record video ≤30 min → YouTube Unlisted","☐ Export notes as PDF","☐ Fill upload form with correct topic","☐ Build questions in Question Builder",
            "☐ Update Aluga 2.0 system prompt","☐ Approve training Q&A pairs","☐ Sync training data to Aluga","☐ Test Aluga response quality"].map(item=>(
            <div key={item} style={{fontSize:12,color:"rgba(255,255,255,.7)"}}>{item}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

const G2 = "#1a9b63"; // needed inside ContentGuidePage
