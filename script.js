const $ = (id) => document.getElementById(id);
const fmt = (n) => Number.isFinite(n) ? Number(n.toPrecision(8)).toString() : 'undefined';
const show = (id, text) => { const node = $(id); if (node) node.textContent = text; };
const readNum = (id) => { const raw=$(id).value.trim(); const n=Number(raw); if(raw===''||!Number.isFinite(n))throw new Error('Please enter a valid number.'); return n; };

// A small real-valued expression parser keeps the calculators dependency-free.
const functionNames = new Set(['sin','cos','tan','cot','sec','csc','asin','acos','atan','acot','asec','acsc','sinh','cosh','tanh','coth','sech','csch','asinh','acosh','atanh','acoth','asech','acsch','exp','ln','log','sqrt','abs']);
function parseExpression(source) {
  source = source.trim();
  if (!source) throw new Error('Enter a mathematical expression first.');
  const raw = [];
  const re = /\s*([0-9]*\.?[0-9]+(?:e[+-]?\d+)?|[a-zA-Z]+|[()+\-*/^])/gy;
  let pos = 0;
  while (pos < source.length) {
    re.lastIndex = pos;
    const match = re.exec(source);
    if (!match) throw new Error(`Unrecognized token near: ${source.slice(pos, pos + 8)}`);
    raw.push(match[1]);
    pos = re.lastIndex;
  }
  const tokens = [];
  const canEnd = (t) => t && (/^(?:[0-9]|[a-zA-Z]|\))/.test(t));
  const canStart = (t) => t && (/^(?:[0-9]|[a-zA-Z]|\()/.test(t));
  for (let i = 0; i < raw.length; i++) {
    const prev = raw[i - 1], curr = raw[i];
    if (canEnd(prev) && canStart(curr) && !(functionNames.has(prev.toLowerCase()) && curr === '(')) tokens.push('*');
    tokens.push(curr);
  }
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const expression = () => {
    let node = term();
    while (peek() === '+' || peek() === '-') { const op = take(); node = {t:'b',op,a:node,b:term()}; }
    return node;
  };
  const term = () => {
    let node = unary();
    while (peek() === '*' || peek() === '/') { const op = take(); node = {t:'b',op,a:node,b:unary()}; }
    return node;
  };
  const unary = () => {
    if (peek() === '+' || peek() === '-') { const op = take(); return {t:'u',op,v:unary()}; }
    return power();
  };
  const power = () => {
    let node = primary();
    if (peek() === '^') { take(); node = {t:'b',op:'^',a:node,b:unary()}; }
    return node;
  };
  const primary = () => {
    const token = take();
    if (!token) throw new Error('Enter a mathematical expression first.');
    if (token === '(') { const node = expression(); if (take() !== ')') throw new Error('Missing closing parenthesis ).'); return node; }
    if (token === ')') throw new Error('Check the parentheses in the expression.');
    if (/^[0-9]/.test(token) || token.startsWith('.')) return {t:'n',v:Number(token)};
    const name = token.toLowerCase();
    if (functionNames.has(name)) {
      if (take() !== '(') throw new Error(`Enter ${name}(x) with parentheses.`);
      const arg = expression();
      if (take() !== ')') throw new Error('Missing closing parenthesis ) after the function.');
      return {t:'f',name,arg};
    }
    if (name === 'x') return {t:'x'};
    if (name === 'y') return {t:'y'};
    if (name === 'pi') return {t:'n',v:Math.PI};
    if (name === 'e') return {t:'n',v:Math.E};
    throw new Error(`Function or symbol ${token} is not supported.`);
  };
  const tree = expression();
  if (index !== tokens.length) throw new Error(`Check the token ${tokens[index]}.`);
  return tree;
}

function applyFunction(name, x) {
  switch (name) {
    case 'sin': return Math.sin(x); case 'cos': return Math.cos(x); case 'tan': return Math.tan(x);
    case 'cot': return Math.cos(x) / Math.sin(x); case 'sec': return 1 / Math.cos(x); case 'csc': return 1 / Math.sin(x);
    case 'sinh': return Math.sinh(x); case 'cosh': return Math.cosh(x); case 'tanh': return Math.tanh(x);
    case 'coth': return Math.cosh(x) / Math.sinh(x); case 'sech': return 1 / Math.cosh(x); case 'csch': return 1 / Math.sinh(x);
    case 'asin': if(Math.abs(x)>1)throw new Error('asin(x) requires −1 ≤ x ≤ 1.'); return Math.asin(x);
    case 'acos': if(Math.abs(x)>1)throw new Error('acos(x) requires −1 ≤ x ≤ 1.'); return Math.acos(x);
    case 'atan': return Math.atan(x); case 'acot': return Math.atan2(1,x);
    case 'asec': if(Math.abs(x)<1)throw new Error('asec(x) requires |x| ≥ 1.'); return Math.acos(1/x);
    case 'acsc': if(Math.abs(x)<1)throw new Error('acsc(x) requires |x| ≥ 1.'); return Math.asin(1/x);
    case 'asinh': return Math.asinh(x);
    case 'acosh': if(x<1)throw new Error('acosh(x) requires x ≥ 1.'); return Math.acosh(x);
    case 'atanh': if(Math.abs(x)>=1)throw new Error('atanh(x) requires |x| < 1.'); return Math.atanh(x);
    case 'acoth': if(Math.abs(x)<=1)throw new Error('acoth(x) requires |x| > 1.'); return Math.atanh(1/x);
    case 'asech': if(x<=0||x>1)throw new Error('asech(x) requires 0 < x ≤ 1.'); return Math.acosh(1/x);
    case 'acsch': if(x===0)throw new Error('acsch(0) is undefined.'); return Math.asinh(1/x);
    case 'exp': return Math.exp(x); case 'ln': if (x <= 0) throw new Error('ln(x) requires x > 0.'); return Math.log(x);
    case 'log': if (x <= 0) throw new Error('log(x) requires x > 0.'); return Math.log10(x);
    case 'sqrt': if (x < 0) throw new Error('Square root requires a non-negative value.'); return Math.sqrt(x);
    case 'abs': return Math.abs(x); case 'sign': return Math.sign(x);
    default: throw new Error(`Function ${name} is not supported.`);
  }
}

function evaluate(node, x, y=NaN) {
  let value;
  if (node.t === 'n') value = node.v;
  else if (node.t === 'x') value = x;
  else if (node.t === 'y') value = y;
  else if (node.t === 'u') value = node.op === '-' ? -evaluate(node.v,x,y) : evaluate(node.v,x,y);
  else if (node.t === 'f') value = applyFunction(node.name,evaluate(node.arg,x,y));
  else {
    const a = evaluate(node.a,x,y), b = evaluate(node.b,x,y);
    if (node.op === '+') value = a+b;
    if (node.op === '-') value = a-b;
    if (node.op === '*') value = a*b;
    if (node.op === '/') { if (b === 0) throw new Error('Division by zero is undefined.'); value = a/b; }
    if (node.op === '^') value = Math.pow(a,b);
  }
  if (!Number.isFinite(value)) throw new Error('The result is not a real number at this value.');
  return value;
}

function num(v) { return {t:'n',v}; }
function simplify(n) {
  if (n.t === 'u') {
    n.v = simplify(n.v);
    if (n.v.t === 'n') return num(n.op === '-' ? -n.v.v : n.v.v);
    if (n.op === '+') return n.v;
    if (n.v.t === 'u' && n.v.op === '-') return n.v.v;
    return n;
  }
  if (n.t === 'f') { n.arg = simplify(n.arg); if (n.arg.t === 'n') { try { return num(applyFunction(n.name,n.arg.v)); } catch {} } return n; }
  if (n.t !== 'b') return n;
  n.a = simplify(n.a); n.b = simplify(n.b);
  const a=n.a,b=n.b, av=a.t==='n'?a.v:null, bv=b.t==='n'?b.v:null;
  if (av !== null && bv !== null) {
    const v = n.op==='+'?av+bv:n.op==='-'?av-bv:n.op==='*'?av*bv:n.op==='/'?(bv===0?NaN:av/bv):Math.pow(av,bv);
    if (Number.isFinite(v)) return num(v);
  }
  if (n.op === '+') { if (av===0) return b; if (bv===0) return a; }
  if (n.op === '-') { if (bv===0) return a; if (av===0) return {t:'u',op:'-',v:b}; }
  if (n.op === '*') { if (av===0||bv===0) return num(0); if (av===1) return b; if (bv===1) return a; if (av===-1) return {t:'u',op:'-',v:b}; if (bv===-1) return {t:'u',op:'-',v:a}; }
  if (n.op === '/') { if (av===0 && bv!==0) return num(0); if (bv===1) return a; }
  if (n.op === '^') { if (bv===0) return num(1); if (bv===1) return a; if (av===1) return num(1); }
  return n;
}
const precedence = (n) => n.t==='b' ? ({'+':1,'-':1,'*':2,'/':2,'^':3}[n.op]) : n.t==='u'?4:5;
function printExpr(n,parent=0,right=false) {
  let s;
  if (n.t==='n') s = Number(n.v.toPrecision(7)).toString();
  else if (n.t==='x') s='x';
  else if (n.t==='y') s='y';
  else if (n.t==='f') s=`${n.name}(${printExpr(n.arg)})`;
  else if (n.t==='u') s=`${n.op}${printExpr(n.v,4)}`;
  else s=`${printExpr(n.a,precedence(n))} ${n.op} ${printExpr(n.b,precedence(n),true)}`;
  return precedence(n)<parent || (right && n.t==='b' && ['-','/'].includes(n.op)) ? `(${s})` : s;
}
function domainRestrictions(node, out=[]) {
  if(node.t==='b'){
    if(node.op==='/')out.push(`${printExpr(node.b)} ≠ 0`);
    domainRestrictions(node.a,out);domainRestrictions(node.b,out);
  } else if(node.t==='u')domainRestrictions(node.v,out);
  else if(node.t==='f'){
    const arg=printExpr(node.arg);
    if(node.name==='ln'||node.name==='log')out.push(`${arg} > 0`);
    if(node.name==='sqrt')out.push(`${arg} ≥ 0`);
    if(node.name==='tan'||node.name==='sec')out.push(`cos(${arg}) ≠ 0`);
    if(node.name==='cot'||node.name==='csc')out.push(`sin(${arg}) ≠ 0`);
    if(node.name==='coth'||node.name==='csch')out.push(`${arg} ≠ 0`);
    if(node.name==='asin'||node.name==='acos')out.push(`−1 ≤ ${arg} ≤ 1`);
    if(node.name==='asec'||node.name==='acsc')out.push(`|${arg}| ≥ 1`);
    if(node.name==='acosh')out.push(`${arg} ≥ 1`);
    if(node.name==='atanh')out.push(`|${arg}| < 1`);
    if(node.name==='acoth')out.push(`|${arg}| > 1`);
    if(node.name==='asech')out.push(`0 < ${arg} ≤ 1`);
    if(node.name==='acsch')out.push(`${arg} ≠ 0`);
    domainRestrictions(node.arg,out);
  }
  return [...new Set(out)];
}

function derivative(node, rules) {
  if (node.t==='n') return num(0);
  if (node.t==='x') return num(1);
  if (node.t==='u') { rules.add('Sign rule'); return simplify({t:'u',op:node.op,v:derivative(node.v,rules)}); }
  if (node.t==='b') {
    const da=derivative(node.a,rules), db=derivative(node.b,rules);
    if (node.op==='+'||node.op==='-') { rules.add('Sum and difference rules'); return simplify({t:'b',op:node.op,a:da,b:db}); }
    if (node.op==='*') { rules.add('Product rule'); return simplify({t:'b',op:'+',a:{t:'b',op:'*',a:da,b:node.b},b:{t:'b',op:'*',a:node.a,b:db}}); }
    if (node.op==='/') { rules.add('Quotient rule'); return simplify({t:'b',op:'/',a:{t:'b',op:'-',a:{t:'b',op:'*',a:da,b:node.b},b:{t:'b',op:'*',a:node.a,b:db}},b:{t:'b',op:'^',a:node.b,b:num(2)}}); }
    if (node.op==='^') {
      if (node.b.t==='n') { rules.add('Power rule'); return simplify({t:'b',op:'*',a:{t:'b',op:'*',a:node.b,b:{t:'b',op:'^',a:node.a,b:num(node.b.v-1)}},b:da}); }
      rules.add('Power and chain rules');
      return simplify({t:'b',op:'*',a:node,b:{t:'b',op:'+',a:{t:'b',op:'*',a:db,b:{t:'f',name:'ln',arg:node.a}},b:{t:'b',op:'*',a:node.b,b:{t:'b',op:'/',a:da,b:node.a}}}});
    }
  }
  const u=node.arg, du=derivative(u,rules), f=(name,arg=u)=>({t:'f',name,arg}), mul=(a,b)=>({t:'b',op:'*',a,b}), pow=(a,b)=>({t:'b',op:'^',a,b});
  rules.add('Chain rule');
  let outer;
  switch(node.name){
    case 'sin': outer=f('cos'); break; case 'cos': outer={t:'u',op:'-',v:f('sin')}; break;
    case 'tan': outer=pow(f('sec'),num(2)); break; case 'cot': outer={t:'u',op:'-',v:pow(f('csc'),num(2))}; break;
    case 'sec': outer=mul(f('sec'),f('tan')); break; case 'csc': outer={t:'u',op:'-',v:mul(f('csc'),f('cot'))}; break;
    case 'sinh': outer=f('cosh'); break; case 'cosh': outer=f('sinh'); break;
    case 'tanh': outer=pow(f('sech'),num(2)); break; case 'coth': outer={t:'u',op:'-',v:pow(f('csch'),num(2))}; break;
    case 'sech': outer={t:'u',op:'-',v:mul(f('sech'),f('tanh'))}; break; case 'csch': outer={t:'u',op:'-',v:mul(f('csch'),f('coth'))}; break;
    case 'asin': outer={t:'b',op:'/',a:num(1),b:f('sqrt',{t:'b',op:'-',a:num(1),b:pow(u,num(2))})}; break;
    case 'acos': outer={t:'u',op:'-',v:{t:'b',op:'/',a:num(1),b:f('sqrt',{t:'b',op:'-',a:num(1),b:pow(u,num(2))})}}; break;
    case 'atan': case 'acot': outer={t:'b',op:'/',a:num(node.name==='acot'?-1:1),b:{t:'b',op:'+',a:num(1),b:pow(u,num(2))}}; break;
    case 'asec': case 'acsc': outer={t:'b',op:'/',a:num(node.name==='acsc'?-1:1),b:mul(f('abs',u),f('sqrt',{t:'b',op:'-',a:pow(u,num(2)),b:num(1)}))}; break;
    case 'asinh': outer={t:'b',op:'/',a:num(1),b:f('sqrt',{t:'b',op:'+',a:pow(u,num(2)),b:num(1)})}; break;
    case 'acosh': outer={t:'b',op:'/',a:num(1),b:mul(f('sqrt',{t:'b',op:'-',a:u,b:num(1)}),f('sqrt',{t:'b',op:'+',a:u,b:num(1)}))}; break;
    case 'atanh': case 'acoth': outer={t:'b',op:'/',a:num(node.name==='acoth'?-1:1),b:{t:'b',op:'-',a:num(1),b:pow(u,num(2))}}; break;
    case 'asech': outer={t:'u',op:'-',v:{t:'b',op:'/',a:num(1),b:mul(u,f('sqrt',{t:'b',op:'-',a:num(1),b:pow(u,num(2))}))}}; break;
    case 'acsch': outer={t:'u',op:'-',v:{t:'b',op:'/',a:num(1),b:mul(f('abs',u),f('sqrt',{t:'b',op:'+',a:pow(u,num(2)),b:num(1)}))}}; break;
    case 'exp': outer=f('exp'); break; case 'ln': outer={t:'b',op:'/',a:num(1),b:u}; break;
    case 'log': outer={t:'b',op:'/',a:num(1/Math.LN10),b:u}; break; case 'sqrt': outer={t:'b',op:'/',a:num(1/2),b:f('sqrt')}; break;
    case 'abs': outer={t:'f',name:'sign',arg:u}; break;
    default: throw new Error(`Cannot differentiate ${node.name}.`);
  }
  return simplify(mul(outer,du));
}

function sampleSide(node, a, side) {
  const hs=[1e-3,1e-4,1e-5,1e-6]; const values=[];
  for (const h of hs) { try { values.push(evaluate(node,a+(side==='left'?-h:h))); } catch {} }
  return values;
}
function estimateSide(node, a, side) { const values=sampleSide(node,a,side); return values.length ? values[values.length-1] : null; }
function tendsUnbounded(values) {
  if(values.length<3)return false;
  const m=values.map(Math.abs);
  return m.at(-1)>1e5 && m.at(-1)>m.at(-2)*5 && m.at(-2)>m.at(-3)*5;
}
function close(a,b,tol=1e-4){ return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol*(1+Math.max(Math.abs(a),Math.abs(b))); }

// LECTURE 01: compositions, a pointwise domain check, and a numerical parity hint.
if ($('composeFunctions')) $('composeFunctions').addEventListener('click',()=>{
  try {
    const f=parseExpression($('composeF').value),g=parseExpression($('composeG').value),x=readNum('composeX');
    const fg=evaluate(f,evaluate(g,x)),gf=evaluate(g,evaluate(f,x));
    show('composeResult',`f(g(${fmt(x)})) ≈ ${fmt(fg)}\ng(f(${fmt(x)})) ≈ ${fmt(gf)}`);
  } catch(e) { show('composeResult',e.message); }
});
if ($('checkFunction')) $('checkFunction').addEventListener('click',()=>{
  try {
    const node=parseExpression($('functionExpr').value),x=readNum('domainX'),value=evaluate(node,x);
    const min=readNum('rangeMin'),max=readNum('rangeMax');
    if(min>=max)throw new Error('The interval end must be greater than its start.');
    const probes=[.37,.81,1.29,2.11]; let even=true,odd=true;
    for(const p of probes){ try{const a=evaluate(node,p),b=evaluate(node,-p);if(!close(a,b,1e-7))even=false;if(!close(a,-b,1e-7))odd=false;}catch{even=false;odd=false;} }
    const parity=even?'The function appears even':odd?'The function appears odd':'No even or odd symmetry detected';
    let low=Infinity,high=-Infinity,count=0;
    for(let i=0;i<=500;i++){const t=min+(max-min)*i/500;try{const v=evaluate(node,t);low=Math.min(low,v);high=Math.max(high,v);count++;}catch{}}
    const restrictions=domainRestrictions(node);
    show('functionResult',`f(${fmt(x)}) = ${fmt(value)}; x is in the domain.\nApproximate range on [${fmt(min)}, ${fmt(max)}]: ${count?`[${fmt(low)}, ${fmt(high)}]`:'No defined values'} (numerical samples).\n${parity} (numerical check).\n${restrictions.length?`Domain restrictions: ${restrictions.join(', ')}`:'No domain restrictions detected in the expression.'}`);
  } catch(e) { show('functionResult',`The value is outside the domain or the expression is incomplete: ${e.message}`); }
});

// LECTURE 02: numerical one-sided, two-sided, and infinite limits.
if ($('findLimit')) $('findLimit').addEventListener('click',()=>{
  try {
    const node=parseExpression($('limitExpr').value),at=readNum('limitAt'),side=$('limitSide').value;
    if(side==='posInf'||side==='negInf'){
      const sign=side==='posInf'?1:-1,vals=[];
      for(const n of [100,1000,10000]){try{vals.push(evaluate(node,sign*n));}catch{}}
      if(!vals.length) throw new Error('The expression is undefined for large values.');
      show('limitResult',`As x → ${side==='posInf'?'+∞':'−∞'}: f(x) ≈ ${vals.map(fmt).join(' ← ')}\nLast estimate: ${fmt(vals.at(-1))} (numerical estimate)`); return;
    }
    const left=side==='right'?null:estimateSide(node,at,'left');
    const right=side==='left'?null:estimateSide(node,at,'right');
    if(side==='left') show('limitResult',left===null?'The left-hand limit is undefined.':`From the left: f(x) ≈ ${fmt(left)} (numerical estimate)`);
    else if(side==='right') show('limitResult',right===null?'The right-hand limit is undefined.':`From the right: f(x) ≈ ${fmt(right)} (numerical estimate)`);
    else if(left===null||right===null) show('limitResult',`From the left: ${left===null?'undefined':fmt(left)}\nFrom the right: ${right===null?'undefined':fmt(right)}\nThe limit cannot be confirmed numerically.`);
    else show('limitResult',`From the left: ${fmt(left)} · From the right: ${fmt(right)}\n${close(left,right)?`The limit appears to exist ≈ ${fmt((left+right)/2)}`:'The values differ; the two-sided limit likely does not exist.'}`);
  } catch(e) { show('limitResult',e.message); }
});
if ($('checkContinuity')) $('checkContinuity').addEventListener('click',()=>{
  try {
    const node=parseExpression($('continuityExpr').value),a=readNum('continuityAt');
    let at=null; try{at=evaluate(node,a);}catch{}
    const leftValues=sampleSide(node,a,'left'),rightValues=sampleSide(node,a,'right');
    const left=leftValues.length?leftValues.at(-1):null,right=rightValues.length?rightValues.at(-1):null;
    let verdict;
    if(tendsUnbounded(leftValues)||tendsUnbounded(rightValues)) verdict='Values grow without bound near the point: a possible infinite discontinuity.';
    else if(left!==null&&right!==null&&!close(left,right)) verdict='The one-sided limits differ: a possible jump discontinuity.';
    else if(left===null||right===null) verdict='One of the one-sided limits could not be estimated near the point.';
    else if(at===null) verdict='The limit appears to exist, but f(a) is undefined: a possible removable discontinuity.';
    else if(close(left,at)&&close(right,at)) verdict='The function appears continuous at this point.';
    else verdict='The limit appears to exist but differs from f(a): a possible removable discontinuity.';
    show('continuityResult',`f(a): ${at===null?'undefined':fmt(at)} · From the left: ${left===null?'undefined':fmt(left)} · From the right: ${right===null?'undefined':fmt(right)}\n${verdict}`);
  } catch(e) { show('continuityResult',e.message); }
});

// LECTURE 03: trigonometric, exponential, and hyperbolic functions.
if ($('calculateTrans')) $('calculateTrans').addEventListener('click',()=>{
  try {
    const type=$('transType').value,unit=$('transUnit').value;const original=readNum('transValue');let x=original;
    if(['sin','cos','tan','cot','sec','csc'].includes(type)&&unit==='deg')x=x*Math.PI/180;
    const value=applyFunction(type,x);show('transResult',`${type}(${fmt(original)}) ≈ ${fmt(value)}${['sin','cos','tan','cot','sec','csc'].includes(type)?` · angle ${unit==='deg'?'in degrees':'in radians'}`:''}`);
  } catch(e) { show('transResult',e.message); }
});

// LECTURE 04: principal inverse branches, logarithms, and inverse hyperbolics.
if ($('calculateInverse')) $('calculateInverse').addEventListener('click',()=>{
  try {
    const type=$('inverseType').value,x=readNum('inverseValue'),unit=$('inverseUnit').value;let a=2,b=0,n=1,y,formula=type;
    if(['linearInv','logInv','expBaseInv'].includes(type))a=readNum('inverseBase');
    if(type==='linearInv')b=readNum('inverseOffset');
    if(type==='powerInv')n=readNum('inversePower');
    if(type==='linearInv'){
      if(a===0)throw new Error('The coefficient of x must be nonzero for the function to have an inverse.');
      y=(x-b)/a;formula=`f⁻¹(y) = (y − ${fmt(b)}) / ${fmt(a)}`;
    } else if(type==='powerInv'){
      if(n===0)throw new Error('The exponent n must be nonzero.');
      if(Number.isInteger(n)&&Math.abs(n)%2===0&&x<0)throw new Error('For an even exponent, y must be non-negative; the principal branch uses x ≥ 0.');
      if(!Number.isInteger(n)&&x<0)throw new Error('This real root does not accept a negative y value.');
      y=Number.isInteger(n)&&Math.abs(n)%2===1?Math.sign(x)*Math.pow(Math.abs(x),1/n):Math.pow(x,1/n);
      formula=`f⁻¹(y) = ${fmt(y)} (principal branch)`;
    } else if(['asin','acos','atan','acot','asec','acsc'].includes(type)){
      if((type==='asin'||type==='acos')&&Math.abs(x)>1)throw new Error('sin⁻¹ and cos⁻¹ require −1 ≤ x ≤ 1.');
      if((type==='asec'||type==='acsc')&&Math.abs(x)<1)throw new Error('sec⁻¹ and csc⁻¹ require |x| ≥ 1.');
      y=type==='asin'?Math.asin(x):type==='acos'?Math.acos(x):type==='atan'?Math.atan(x):type==='acot'?Math.atan2(1,x):type==='asec'?Math.acos(1/x):Math.asin(1/x);
      if(unit==='deg')y=y*180/Math.PI;
    } else if(type==='expInv'){if(x<=0)throw new Error('ln(x) requires x > 0.');y=Math.log(x);}
    else if(type==='lnInv')y=Math.exp(x);
    else if(type==='logInv'||type==='expBaseInv'){
      if(a<=0||a===1)throw new Error('The base a must be positive and different from 1.');
      if(type==='expBaseInv'&&x<=0)throw new Error('logₐ(x) requires x > 0.');
      y=type==='logInv'?Math.pow(a,x):Math.log(x)/Math.log(a);formula=type==='logInv'?`${fmt(a)}^x`:`log_${fmt(a)}(x)`;
    } else if(type==='asinh')y=Math.asinh(x);
    else if(type==='acosh'){if(x<1)throw new Error('cosh⁻¹(x) requires x ≥ 1.');y=Math.acosh(x);}
    else if(type==='atanh'){if(Math.abs(x)>=1)throw new Error('tanh⁻¹(x) requires |x| < 1.');y=Math.atanh(x);}
    else if(type==='acoth'){if(Math.abs(x)<=1)throw new Error('coth⁻¹(x) requires |x| > 1.');y=Math.atanh(1/x);}
    else if(type==='asech'){if(x<=0||x>1)throw new Error('sech⁻¹(x) requires 0 < x ≤ 1.');y=Math.acosh(1/x);}
    else if(type==='acsch'){if(x===0)throw new Error('csch⁻¹(0) is undefined.');y=Math.asinh(1/x);}
    if(!Number.isFinite(y))throw new Error('The result is not a real number.');
    show('inverseResult',type==='linearInv'||type==='powerInv'?`${formula}\nf⁻¹(${fmt(x)}) ≈ ${fmt(y)}`:`${formula} at x = ${fmt(x)} ≈ ${fmt(y)}${['asin','acos','atan','acot','asec','acsc'].includes(type)?` ${unit==='deg'?'°':'rad'}`:''}`);
  } catch(e) { show('inverseResult',e.message); }
});

// LECTURES 05–06: symbolic first, second, and third derivatives.
if ($('differentiate')) $('differentiate').addEventListener('click',()=>{
  try {
    const node=parseExpression($('derivativeExpr').value),x=readNum('derivativeX'),order=Number($('derivativeOrder').value),rules=new Set();
    let d=node;
    for(let i=0;i<order;i++){const stepRules=new Set();d=simplify(derivative(d,stepRules));stepRules.forEach(rule=>rules.add(rule));}
    const value=evaluate(d,x),symbol=`f${'′'.repeat(order)}`;
    show('derivativeResult',`${symbol}(x) = ${printExpr(d)}\n${symbol}(${fmt(x)}) = ${fmt(value)}\nRules used: ${[...rules].join(', ')||'derivative of a constant'}`);
  } catch(e) { show('derivativeResult',e.message); }
});

function numericSlope(node, x, y=undefined, axis='x') {
  const center=axis==='x'?x:y,h=1e-5*Math.max(1,Math.abs(center));
  const plus=axis==='x'?evaluate(node,x+h,y):evaluate(node,x,y+h);
  const minus=axis==='x'?evaluate(node,x-h,y):evaluate(node,x,y-h);
  return (plus-minus)/(2*h);
}

if ($('calculateImplicit')) $('calculateImplicit').addEventListener('click',()=>{
  try {
    const node=parseExpression($('implicitExpr').value),x=readNum('implicitX'),y=readNum('implicitY');
    const residual=evaluate(node,x,y),fx=numericSlope(node,x,y,'x'),fy=numericSlope(node,x,y,'y');
    if(Math.abs(fy)<1e-10)throw new Error('F_y is approximately 0 here, so dy/dx is not defined by this formula.');
    const slope=-fx/fy,pointNote=Math.abs(residual)>1e-4*(1+Math.abs(fx)+Math.abs(fy))?' The entered point is not very close to F(x,y)=0.':'';
    show('implicitResult',`F(${fmt(x)}, ${fmt(y)}) ≈ ${fmt(residual)}\nF_x ≈ ${fmt(fx)}; F_y ≈ ${fmt(fy)}\ndy/dx = −F_x/F_y ≈ ${fmt(slope)}.${pointNote}`);
  } catch(e) { show('implicitResult',e.message); }
});

if ($('calculateParametric')) $('calculateParametric').addEventListener('click',()=>{
  try {
    const t=readNum('paramT'),xNode=parseExpression($('paramX').value.replace(/\bt\b/gi,'x')),yNode=parseExpression($('paramY').value.replace(/\bt\b/gi,'x'));
    const dx=numericSlope(xNode,t),dy=numericSlope(yNode,t);
    if(Math.abs(dx)<1e-10)throw new Error('dx/dt is approximately 0 here, so dy/dx is undefined or has a vertical tangent.');
    show('parametricResult',`At t = ${fmt(t)}: dx/dt ≈ ${fmt(dx)}; dy/dt ≈ ${fmt(dy)}\ndy/dx = (dy/dt)/(dx/dt) ≈ ${fmt(dy/dx)}.`);
  } catch(e) { show('parametricResult',e.message); }
});

if ($('calculateLogDiff')) $('calculateLogDiff').addEventListener('click',()=>{
  try {
    const node=parseExpression($('logDiffExpr').value),x=readNum('logDiffX'),y=evaluate(node,x);
    if(Math.abs(y)<1e-12)throw new Error('Logarithmic differentiation requires y ≠ 0 at this point.');
    const rules=new Set(),d=simplify(derivative(node,rules)),slope=evaluate(d,x),logDerivative=simplify({t:'b',op:'/',a:d,b:node});
    show('logDiffResult',`y′/y = d/dx[ln|y|] = ${printExpr(logDerivative)}\nAt x = ${fmt(x)}: y = ${fmt(y)}; y′/y ≈ ${fmt(slope/y)}\ny′ = y·(y′/y) ≈ ${fmt(y*(slope/y))}\nRules used: ${[...rules].join(', ')||'constant rule'}`);
  } catch(e) { show('logDiffResult',e.message); }
});

if ($('calculateSeries')) $('calculateSeries').addEventListener('click',()=>{
  try {
    const node=parseExpression($('seriesExpr').value),center=readNum('seriesCenter'),target=readNum('seriesTarget'),order=Number($('seriesOrder').value);
    let d=node,factorial=1,approximation=0;const coefficients=[];
    for(let k=0;k<=order;k++){
      if(k>0){d=simplify(derivative(d,new Set()));factorial*=k;}
      const coefficient=evaluate(d,center)/factorial;
      coefficients.push(coefficient);approximation+=coefficient*Math.pow(target-center,k);
    }
    const polynomial=coefficients.map((coefficient,k)=>{
      const magnitude=fmt(Math.abs(coefficient));
      const term=k===0?magnitude:`${magnitude}·(x − ${fmt(center)})${k===1?'':`^${k}`}`;
      return `${k===0?(coefficient<0?'−':''):coefficient<0?' − ':' + '}${term}`;
    }).join('');
    show('seriesResult',`T_${order}(x) ≈ ${polynomial}\nAt x = ${fmt(target)}: f(x) ≈ ${fmt(approximation)}${center===0?' (Maclaurin approximation)':' (Taylor approximation)'}`);
  } catch(e) { show('seriesResult',e.message); }
});

// LECTURES 03–04: plot the trigonometric functions and principal inverse branches.
const graphSpecs = {
  sin:  {label:'sin x', facts:'Domain: ℝ · Range: [−1, 1] · Period: 2π', xMin:-2*Math.PI, xMax:2*Math.PI, yMin:-1.35, yMax:1.35, xTicks:[[-2*Math.PI,'−2π'],[-1.5*Math.PI,'−3π/2'],[-Math.PI,'−π'],[-.5*Math.PI,'−π/2'],[0,'0'],[.5*Math.PI,'π/2'],[Math.PI,'π'],[1.5*Math.PI,'3π/2'],[2*Math.PI,'2π']], yTicks:[[-1,'−1'],[0,'0'],[1,'1']], fn:Math.sin},
  cos:  {label:'cos x', facts:'Domain: ℝ · Range: [−1, 1] · Period: 2π', xMin:-2*Math.PI, xMax:2*Math.PI, yMin:-1.35, yMax:1.35, xTicks:[[-2*Math.PI,'−2π'],[-1.5*Math.PI,'−3π/2'],[-Math.PI,'−π'],[-.5*Math.PI,'−π/2'],[0,'0'],[.5*Math.PI,'π/2'],[Math.PI,'π'],[1.5*Math.PI,'3π/2'],[2*Math.PI,'2π']], yTicks:[[-1,'−1'],[0,'0'],[1,'1']], fn:Math.cos},
  tan:  {label:'tan x', facts:'Domain: x ≠ π/2 + kπ · Range: ℝ · Period: π', xMin:-2*Math.PI, xMax:2*Math.PI, yMin:-3.5, yMax:3.5, xTicks:[[-2*Math.PI,'−2π'],[-1.5*Math.PI,'−3π/2'],[-Math.PI,'−π'],[-.5*Math.PI,'−π/2'],[0,'0'],[.5*Math.PI,'π/2'],[Math.PI,'π'],[1.5*Math.PI,'3π/2'],[2*Math.PI,'2π']], yTicks:[[-3,'−3'],[0,'0'],[3,'3']], fn:Math.tan},
  cot:  {label:'cot x', facts:'Domain: x ≠ kπ · Range: ℝ · Period: π', xMin:-2*Math.PI, xMax:2*Math.PI, yMin:-3.5, yMax:3.5, xTicks:[[-2*Math.PI,'−2π'],[-1.5*Math.PI,'−3π/2'],[-Math.PI,'−π'],[-.5*Math.PI,'−π/2'],[0,'0'],[.5*Math.PI,'π/2'],[Math.PI,'π'],[1.5*Math.PI,'3π/2'],[2*Math.PI,'2π']], yTicks:[[-3,'−3'],[0,'0'],[3,'3']], fn:x=>Math.cos(x)/Math.sin(x)},
  sec:  {label:'sec x', facts:'Domain: x ≠ π/2 + kπ · Range: (−∞, −1] ∪ [1, ∞) · Period: 2π', xMin:-2*Math.PI, xMax:2*Math.PI, yMin:-3.3, yMax:3.3, xTicks:[[-2*Math.PI,'−2π'],[-1.5*Math.PI,'−3π/2'],[-Math.PI,'−π'],[-.5*Math.PI,'−π/2'],[0,'0'],[.5*Math.PI,'π/2'],[Math.PI,'π'],[1.5*Math.PI,'3π/2'],[2*Math.PI,'2π']], yTicks:[[-3,'−3'],[-1,'−1'],[0,'0'],[1,'1'],[3,'3']], fn:x=>1/Math.cos(x)},
  csc:  {label:'csc x', facts:'Domain: x ≠ kπ · Range: (−∞, −1] ∪ [1, ∞) · Period: 2π', xMin:-2*Math.PI, xMax:2*Math.PI, yMin:-3.3, yMax:3.3, xTicks:[[-2*Math.PI,'−2π'],[-1.5*Math.PI,'−3π/2'],[-Math.PI,'−π'],[-.5*Math.PI,'−π/2'],[0,'0'],[.5*Math.PI,'π/2'],[Math.PI,'π'],[1.5*Math.PI,'3π/2'],[2*Math.PI,'2π']], yTicks:[[-3,'−3'],[-1,'−1'],[0,'0'],[1,'1'],[3,'3']], fn:x=>1/Math.sin(x)},
  asin: {label:'sin⁻¹ x', facts:'Domain: [−1, 1] · Range: [−π/2, π/2] · Increasing', xMin:-1, xMax:1, yMin:-1.8, yMax:1.8, xTicks:[[-1,'−1'],[-.5,'−0.5'],[0,'0'],[.5,'0.5'],[1,'1']], yTicks:[[-Math.PI/2,'−π/2'],[-Math.PI/4,'−π/4'],[0,'0'],[Math.PI/4,'π/4'],[Math.PI/2,'π/2']], fn:Math.asin},
  acos: {label:'cos⁻¹ x', facts:'Domain: [−1, 1] · Range: [0, π] · Decreasing', xMin:-1, xMax:1, yMin:-.2, yMax:3.4, xTicks:[[-1,'−1'],[-.5,'−0.5'],[0,'0'],[.5,'0.5'],[1,'1']], yTicks:[[0,'0'],[Math.PI/2,'π/2'],[Math.PI,'π']], fn:Math.acos},
  atan: {label:'tan⁻¹ x', facts:'Domain: ℝ · Range: (−π/2, π/2) · Increasing', xMin:-5, xMax:5, yMin:-1.8, yMax:1.8, xTicks:[[-5,'−5'],[-2.5,'−2.5'],[0,'0'],[2.5,'2.5'],[5,'5']], yTicks:[[-Math.PI/2,'−π/2'],[-Math.PI/4,'−π/4'],[0,'0'],[Math.PI/4,'π/4'],[Math.PI/2,'π/2']], fn:Math.atan},
  exp:  {label:'eˣ', facts:'Domain: ℝ · Range: (0, ∞) · Increasing', xMin:-3, xMax:3, yMin:-.3, yMax:21, xTicks:[[-3,'−3'],[-2,'−2'],[-1,'−1'],[0,'0'],[1,'1'],[2,'2'],[3,'3']], yTicks:[[0,'0'],[1,'1'],[2,'2'],[4,'4'],[8,'8'],[16,'16']], fn:Math.exp},
  ln:   {label:'ln x', facts:'Domain: (0, ∞) · Range: ℝ · Increasing', xMin:.03, xMax:8, yMin:-4, yMax:3, xTicks:[[.5,'0.5'],[1,'1'],[2,'2'],[4,'4'],[8,'8']], yTicks:[[-3,'−3'],[0,'0'],[Math.log(2),'ln 2'],[Math.log(4),'ln 4']], fn:Math.log},
  sinh: {label:'sinh x', facts:'Domain: ℝ · Range: ℝ · Odd function', xMin:-2.5, xMax:2.5, yMin:-6.5, yMax:6.5, xTicks:[[-2,'−2'],[-1,'−1'],[0,'0'],[1,'1'],[2,'2']], yTicks:[[-5,'−5'],[0,'0'],[5,'5']], fn:Math.sinh},
  cosh: {label:'cosh x', facts:'Domain: ℝ · Range: [1, ∞) · Even function', xMin:-2.5, xMax:2.5, yMin:-.4, yMax:6.5, xTicks:[[-2,'−2'],[-1,'−1'],[0,'0'],[1,'1'],[2,'2']], yTicks:[[0,'0'],[1,'1'],[3,'3'],[5,'5'],[6,'6']], fn:Math.cosh},
  tanh: {label:'tanh x', facts:'Domain: ℝ · Range: (−1, 1) · Odd function', xMin:-4, xMax:4, yMin:-1.25, yMax:1.25, xTicks:[[-4,'−4'],[-2,'−2'],[0,'0'],[2,'2'],[4,'4']], yTicks:[[-1,'−1'],[0,'0'],[1,'1']], fn:Math.tanh},
  coth: {label:'coth x', facts:'Domain: x ≠ 0 · Range: (−∞, −1) ∪ (1, ∞) · Odd function', xMin:-4, xMax:4, yMin:-3.3, yMax:3.3, xTicks:[[-4,'−4'],[-2,'−2'],[0,'0'],[2,'2'],[4,'4']], yTicks:[[-3,'−3'],[-1,'−1'],[0,'0'],[1,'1'],[3,'3']], fn:x=>Math.cosh(x)/Math.sinh(x)},
  sech: {label:'sech x', facts:'Domain: ℝ · Range: (0, 1] · Even function', xMin:-4, xMax:4, yMin:-.1, yMax:1.2, xTicks:[[-4,'−4'],[-2,'−2'],[0,'0'],[2,'2'],[4,'4']], yTicks:[[0,'0'],[.5,'0.5'],[1,'1']], fn:x=>1/Math.cosh(x)},
  csch: {label:'csch x', facts:'Domain: x ≠ 0 · Range: ℝ, y ≠ 0 · Odd function', xMin:-4, xMax:4, yMin:-3.3, yMax:3.3, xTicks:[[-4,'−4'],[-2,'−2'],[0,'0'],[2,'2'],[4,'4']], yTicks:[[-3,'−3'],[-1,'−1'],[0,'0'],[1,'1'],[3,'3']], fn:x=>1/Math.sinh(x)}
};
function renderTrigGraph() {
  const select=$('trigGraphType'),svg=$('trigGraph');
  if(!select||!svg)return;
  const spec=graphSpecs[select.value]||graphSpecs.sin;
  const width=760,height=420,left=60,right=22,top=20,bottom=48;
  const plotW=width-left-right,plotH=height-top-bottom;
  const px=x=>left+(x-spec.xMin)/(spec.xMax-spec.xMin)*plotW;
  const py=y=>top+(spec.yMax-y)/(spec.yMax-spec.yMin)*plotH;
  let drawing='';
  for(const [x,label] of spec.xTicks){
    const X=px(x),Y0=py(spec.yMin),Y1=py(spec.yMax);
    drawing+=`<line class="grid-line" x1="${X}" y1="${Y0}" x2="${X}" y2="${Y1}"/>`;
    drawing+=`<text class="tick-label" x="${X}" y="${height-17}" text-anchor="middle">${label}</text>`;
  }
  for(const [y,label] of spec.yTicks){
    const Y=py(y),X0=px(spec.xMin),X1=px(spec.xMax);
    drawing+=`<line class="grid-line" x1="${X0}" y1="${Y}" x2="${X1}" y2="${Y}"/>`;
    drawing+=`<text class="tick-label" x="${left-9}" y="${Y+4}" text-anchor="end">${label}</text>`;
  }
  if(spec.xMin<=0&&spec.xMax>=0)drawing+=`<line class="axis-line" x1="${px(0)}" y1="${top}" x2="${px(0)}" y2="${height-bottom+2}"/>`;
  if(spec.yMin<=0&&spec.yMax>=0)drawing+=`<line class="axis-line" x1="${left}" y1="${py(0)}" x2="${width-right}" y2="${py(0)}"/>`;
  let path='',pen=false,previousY=null;
  const samples=1200;
  for(let i=0;i<=samples;i++){
    const x=spec.xMin+(spec.xMax-spec.xMin)*i/samples;
    let y;try{y=spec.fn(x);}catch{y=NaN;}
    const visible=Number.isFinite(y)&&y>=spec.yMin&&y<=spec.yMax;
    const jump=previousY!==null&&Math.abs(y-previousY)>(spec.yMax-spec.yMin)*.35;
    if(!visible){pen=false;previousY=null;continue;}
    const X=px(x),Y=py(y);
    path+=`${pen&&!jump?'L':'M'}${X.toFixed(2)},${Y.toFixed(2)} `;
    pen=true;previousY=y;
  }
  drawing+=`<path class="function-curve" d="${path}"/>`;
  drawing+=`<text class="axis-label" x="${width-right-4}" y="${Math.min(height-bottom-8,Math.max(top+15,py(0)-8))}" text-anchor="end">x</text>`;
  drawing+=`<text class="axis-label" x="${Math.min(width-14,Math.max(left+12,px(0)+12))}" y="${top+12}">y</text>`;
  svg.innerHTML=drawing;
  svg.setAttribute('aria-label',`Graph of y equals ${spec.label}`);
  $('graphEquation').textContent=`y = ${spec.label}`;
  $('graphFacts').textContent=spec.facts;
}
if($('trigGraphType')){$('trigGraphType').addEventListener('change',renderTrigGraph);renderTrigGraph();}

// Offer every course function as a pickable example while keeping the formula editable.
const formulaSuggestions = [
  ['x','x'],['x^2','x²'],['x^3','x³'],['1/x','1/x'],['sqrt(x)','√x'],['abs(x)','|x|'],
  ['sin(x)','sin(x)'],['cos(x)','cos(x)'],['tan(x)','tan(x)'],['cot(x)','cot(x)'],['sec(x)','sec(x)'],['csc(x)','csc(x)'],
  ['exp(x)','eˣ = exp(x)'],['2^x','aˣ (change the base)'],['ln(x)','ln(x)'],['log(x)','log₁₀(x)'],['log(x)/log(2)','log₂(x)'],
  ['sinh(x)','sinh(x)'],['cosh(x)','cosh(x)'],['tanh(x)','tanh(x)'],['coth(x)','coth(x)'],['sech(x)','sech(x)'],['csch(x)','csch(x)'],
  ['asin(x)','sin⁻¹(x)'],['acos(x)','cos⁻¹(x)'],['atan(x)','tan⁻¹(x)'],['acot(x)','cot⁻¹(x)'],['asec(x)','sec⁻¹(x)'],['acsc(x)','csc⁻¹(x)'],
  ['asinh(x)','sinh⁻¹(x)'],['acosh(x)','cosh⁻¹(x)'],['atanh(x)','tanh⁻¹(x)'],['acoth(x)','coth⁻¹(x)'],['asech(x)','sech⁻¹(x)'],['acsch(x)','csch⁻¹(x)'],
  ['x^2 + 1','x² + 1'],['(x^2 - 1)/(x - 1)','(x² − 1)/(x − 1)'],['(x^2 + 1)*sin(x)','(x² + 1) sin(x)'],['exp(x) - 1','eˣ − 1'],['ln(1 + x)','ln(1 + x)']
];
document.querySelectorAll('.formula-input').forEach(input=>{
  const entry=document.createElement('div');entry.className='formula-entry';
  const picker=document.createElement('select');picker.className='formula-picker';picker.setAttribute('aria-label','Choose a suggested function or type your own');
  picker.add(new Option('Choose a suggested function',''));
  for(const [value,label] of formulaSuggestions)picker.add(new Option(label,value));
  input.parentNode.insertBefore(entry,input);entry.append(picker,input);
  picker.addEventListener('change',()=>{if(picker.value){input.value=picker.value;input.focus();picker.selectedIndex=0;}});
});
document.querySelectorAll('.formula-input').forEach(input=>input.addEventListener('keydown',event=>{
  if(event.key==='Enter'){
    const button=input.closest('.tool-card')?.querySelector('.calc-btn');
    if(button)button.click();
  }
}));

// Add photo and image-upload controls to every calculator card without
// replacing the editable formula fields or their suggested-function pickers.
const questionImages = new WeakMap();
const MAX_QUESTION_IMAGE_BYTES = 20 * 1024 * 1024;

function addQuestionImageControls(target, insertAfter) {
  if (!target || target.querySelector(':scope > .question-image-tools')) return;
  const widget=document.createElement('div');
  widget.className='question-image-tools';
  const heading=document.createElement('span');
  heading.className='question-image-heading';
  heading.textContent='Question image';
  const actions=document.createElement('div');
  actions.className='question-image-actions';
  const cameraInput=document.createElement('input');
  cameraInput.type='file'; cameraInput.accept='image/*'; cameraInput.capture='environment';
  cameraInput.className='question-image-input'; cameraInput.tabIndex=-1; cameraInput.setAttribute('aria-label','Take a photo of the question');
  const uploadInput=document.createElement('input');
  uploadInput.type='file'; uploadInput.accept='image/*';
  uploadInput.className='question-image-input'; uploadInput.tabIndex=-1; uploadInput.setAttribute('aria-label','Upload a question image');
  const takeButton=document.createElement('button');
  takeButton.type='button'; takeButton.className='question-image-button'; takeButton.textContent='Take a photo';
  takeButton.addEventListener('click',()=>cameraInput.click());
  const uploadButton=document.createElement('button');
  uploadButton.type='button'; uploadButton.className='question-image-button'; uploadButton.textContent='Upload image';
  uploadButton.addEventListener('click',()=>uploadInput.click());
  actions.append(takeButton,uploadButton);
  const preview=document.createElement('div');
  preview.className='question-image-preview'; preview.hidden=true;
  const thumbnail=document.createElement('img'); thumbnail.alt='Preview of the attached math question';
  const filename=document.createElement('span'); filename.className='question-image-filename';
  const removeButton=document.createElement('button'); removeButton.type='button'; removeButton.className='question-image-remove'; removeButton.textContent='Remove';
  removeButton.setAttribute('aria-label','Remove the attached question image');
  preview.append(thumbnail,filename,removeButton);
  let objectUrl='';
  const clearImage=()=>{
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    questionImages.delete(widget);
    objectUrl=''; thumbnail.removeAttribute('src'); filename.textContent='';
    cameraInput.value=''; uploadInput.value=''; preview.hidden=true;
  };
  const showImage=(event)=>{
    const file=event.target.files?.[0];
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
      clearImage();filename.textContent='Please choose a JPG, PNG, or WebP image.';preview.hidden=false;return;
    }
    if(file.size>MAX_QUESTION_IMAGE_BYTES){
      clearImage();filename.textContent='This image is too large. Choose one under 20 MB.';preview.hidden=false;return;
    }
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    questionImages.set(widget,file);
    objectUrl=URL.createObjectURL(file); thumbnail.src=objectUrl;
    filename.textContent=`${file.name} · attached on this device`;
    preview.hidden=false;
  };
  cameraInput.addEventListener('change',showImage);
  uploadInput.addEventListener('change',showImage);
  removeButton.addEventListener('click',clearImage);
  const note=document.createElement('small');
  note.className='question-image-note';
  note.textContent='When the AI service is connected, clicking a calculator button sends this image and the values in this card for solving.';
  widget.append(heading,actions,cameraInput,uploadInput,preview,note);
  if(insertAfter?.parentNode)insertAfter.after(widget); else target.prepend(widget);
}

document.querySelectorAll('.tool-card').forEach(card=>{
  if(card.id==='implicit-tools'){
    card.querySelectorAll('.implicit-section').forEach(section=>{
      const heading=section.querySelector('.tool-subhead');
      const firstLabel=section.querySelector('label');
      addQuestionImageControls(section,heading||null);
      if(!heading&&firstLabel)firstLabel.before(section.querySelector('.question-image-tools'));
    });
    return;
  }
  addQuestionImageControls(card,card.querySelector(':scope > p'));
});

// If a photo is attached, send it to the vision model instead of running the
// typed-expression calculator. Without a photo, the original calculator runs.
function imageToDataUrl(file) {
  return new Promise((resolve,reject)=>{
    createImageBitmap(file).then(bitmap=>{
      const maxEdge=1800;
      const scale=Math.min(1,maxEdge/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext('2d');
      if(!context){bitmap.close();reject(new Error('This browser could not prepare the image.'));return;}
      context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      canvas.toBlob(async blob=>{
        if(!blob){reject(new Error('This image could not be prepared. Try a JPG or PNG.'));return;}
        if(blob.size>3_700_000){reject(new Error('The image is still too large after compression. Crop it or take a closer photo.'));return;}
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(new Error('This image could not be read.'));
        reader.readAsDataURL(blob);
      },'image/jpeg',0.9);
    }).catch(()=>reject(new Error('This image could not be opened. Try a JPG, PNG, or WebP image.')));
  });
}

function questionContext(button, host) {
  const card=button.closest('.tool-card');
  const title=card?.querySelector('h3')?.textContent.trim()||'Mathematics 1 question';
  const subtopic=host.querySelector('.tool-subhead')?.textContent.trim();
  const fields=[...host.querySelectorAll('input:not([type="file"]):not([type="hidden"]):not(.formula-picker), select:not(.formula-picker), textarea')]
    .map(field=>{
      const label=field.labels?.[0]?.textContent.trim()||field.id||'Value';
      const value=(field.value||'').trim();
      return value?`${label}: ${value}`:'';
    }).filter(Boolean);
  return [
    `Tool: ${title}${subtopic?` — ${subtopic}`:''}`,
    `Requested task: ${button.textContent.replace('↗','').trim()}`,
    fields.length?`Values already entered in the card:\n${fields.join('\n')}`:'',
    'Solve the math question shown in the attached image. First read it carefully; if any symbol or value is unclear, say exactly what needs a clearer photo. Give the final answer and short, ordered calculation steps in English. Use plain text, put each step on its own line, and do not use markdown tables or code fences.'
  ].filter(Boolean).join('\n\n');
}

document.addEventListener('click',async event=>{
  const button=event.target.closest?.('.calc-btn');
  if(!button)return;
  const host=button.closest('.implicit-section')||button.closest('.tool-card');
  const imageWidget=host?.querySelector(':scope > .question-image-tools');
  const file=imageWidget&&questionImages.get(imageWidget);
  if(!file)return;

  event.preventDefault();
  event.stopImmediatePropagation();
  const result=host.querySelector('.result');
  if(!result)return;
  const endpoint=window.MATH_ONE_AI_ENDPOINT;
  if(!endpoint){
    result.textContent='AI photo solving is not connected yet. The AI service must be deployed and its URL added to ai-config.js. You can still solve by typing the expression below.';
    return;
  }

  button.disabled=true;
  button.setAttribute('aria-busy','true');
  result.textContent='Reading the question and working through the solution…';
  try{
    const image=await imageToDataUrl(file);
    const response=await fetch(endpoint,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({image,question:questionContext(button,host)}),
      signal:AbortSignal.timeout(90000)
    });
    const payload=await response.json().catch(()=>({}));
    if(!response.ok){
      const messages={
        413:'This image is too large to send. Crop it or take a closer photo.',
        429:'The AI service is busy or has reached its request limit. Wait a little, then try again.',
        503:'The AI service is temporarily unavailable. Try again in a moment.'
      };
      throw new Error(messages[response.status]||payload.error||'The AI could not solve this image. Try a clearer photo.');
    }
    if(!payload.solution)throw new Error('The AI service returned an empty answer. Try again.');
    result.textContent=payload.solution;
    result.classList.add('ai-solution');
  }catch(error){
    result.textContent=error.name==='TimeoutError'
      ?'The AI took too long to answer. Try again with a smaller or clearer photo.'
      :error.message==='Failed to fetch'
        ?'Could not connect to the AI service. Check its deployment URL and your internet connection.'
        :error.message||'The AI could not solve this image. Try again.';
  }finally{
    button.disabled=false;
    button.removeAttribute('aria-busy');
  }
},true);
