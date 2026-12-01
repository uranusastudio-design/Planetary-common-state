/** Safe decimal expression language. No JavaScript compilation or property access.
 * Arithmetic is rounded to the chosen significant-digit precision. Absorbing an
 * entire nonzero addend is an explicit precision failure, not an invisible zero.
 * sinpi/cospi reduce the exact decimal argument modulo 2 before multiplying by pi.
 */
import Decimal from './vendor/decimal.mjs';

export class MathError extends Error {
  constructor(code, message) { super(message); this.name = 'MathError'; this.code = code; }
}
const fail = (code, message) => { throw new MathError(code, message); };
const LIMITS = Object.freeze({ characters:4096, nodes:512, depth:64, operations:4096, minPrecision:20, maxPrecision:512 });
const FORBIDDEN = new Set(['__proto__','prototype','constructor','eval','Function','globalThis','window','document','process','require','import','Infinity','NaN','undefined']);
const ARITIES = Object.freeze({sin:[1,1],cos:[1,1],tan:[1,1],asin:[1,1],acos:[1,1],atan:[1,1],atan2:[2,2],sinpi:[1,1],cospi:[1,1],sqrt:[1,1],abs:[1,1],exp:[1,1],ln:[1,1],log:[1,2],log10:[1,1],floor:[1,1],ceil:[1,1],min:[1,32],max:[1,32],pow:[2,2],if:[3,3]});
const BINDING = Object.freeze({'||':[2,3],'&&':[4,5],'==':[6,7],'!=':[6,7],'<':[8,9],'<=':[8,9],'>':[8,9],'>=':[8,9],'+':[10,11],'-':[10,11],'*':[20,21],'/':[20,21],'%':[20,21],'^':[30,30]});
const NUMERIC = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
const SIGNED_NUMERIC = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function tokenize(expression) {
  if(typeof expression === 'number') {
    if(!Number.isFinite(expression)) fail('NON_FINITE','Expression must be finite; infinity belongs to asymptotic analysis.');
    expression=String(expression);
  }
  if(typeof expression!=='string'||!expression.trim()) fail('SYNTAX','Enter a nonempty mathematical expression.');
  if(expression.length>LIMITS.characters) fail('RESOURCE_LIMIT',`Expression exceeds ${LIMITS.characters} characters.`);
  const tokens=[];let i=0;
  while(i<expression.length) {
    if(/\s/.test(expression[i])) {i++;continue;}
    const text=expression.slice(i),number=text.match(NUMERIC);
    if(number) {tokens.push({type:'number',value:number[0]});i+=number[0].length;}
    else {
      const identifier=text.match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if(identifier) {
        const name=identifier[0];
        if(name.length>64||FORBIDDEN.has(name)) fail('UNSAFE_EXPRESSION',`Identifier is not permitted: ${name}`);
        tokens.push({type:'identifier',value:name});i+=name.length;
      } else {
        const operator=text.match(/^(?:<=|>=|==|!=|&&|\|\||[+\-*/%^<>()!,?:])/);
        if(!operator) fail('SYNTAX',`Unsupported character at position ${i+1}. Only mathematical expressions are accepted.`);
        tokens.push({type:'operator',value:operator[0]});i+=operator[0].length;
      }
    }
    if(tokens.length>LIMITS.nodes*3) fail('RESOURCE_LIMIT','Expression has too many tokens.');
  }
  tokens.push({type:'end',value:''});return tokens;
}

export function parseExpression(expression) {
  const tokens=tokenize(expression);let position=0,nodes=0;
  const node=value=>{if(++nodes>LIMITS.nodes)fail('RESOURCE_LIMIT',`Expression exceeds ${LIMITS.nodes} nodes.`);return value;};
  const take=value=>{if(tokens[position].value!==value)fail('SYNTAX',`Expected “${value}”.`);position++;};
  function parse(minimum=0,depth=0) {
    if(depth>LIMITS.depth)fail('RESOURCE_LIMIT','Expression nesting is too deep.');
    const token=tokens[position++];let left;
    if(token.type==='number')left=node({type:'number',value:token.value});
    else if(token.type==='identifier') {
      if(tokens[position].value==='(') {
        if(!Object.hasOwn(ARITIES,token.value))fail('UNSUPPORTED_FUNCTION',`Function is not supported: ${token.value}`);
        position++;const args=[];
        if(tokens[position].value!==')') {
          do {args.push(parse(0,depth+1));if(tokens[position].value!==',')break;position++;}while(true);
        }
        take(')');const [low,high]=ARITIES[token.value];
        if(args.length<low||args.length>high)fail('ARGUMENT_COUNT',`${token.value} expects ${low===high?low:`${low}–${high}`} arguments.`);
        left=node({type:'call',name:token.value,args});
      } else left=node({type:'identifier',name:token.value});
    } else if(token.value==='(') {left=parse(0,depth+1);take(')');}
    else if(['+','-','!'].includes(token.value))left=node({type:'unary',operator:token.value,argument:parse(25,depth+1)});
    else fail('SYNTAX','Expected a number, variable, function or parenthesized expression.');
    while(true) {
      const operator=tokens[position].value;
      if(operator==='?'&&minimum<=1) {
        position++;const consequent=parse(0,depth+1);take(':');const alternate=parse(1,depth+1);
        left=node({type:'conditional',condition:left,consequent,alternate});continue;
      }
      const binding=BINDING[operator];if(!binding||binding[0]<minimum)break;
      position++;left=node({type:'binary',operator,left,right:parse(binding[1],depth+1)});
    }
    return left;
  }
  const ast=parse();if(tokens[position].type!=='end')fail('SYNTAX','Unexpected token; implicit multiplication and assignment are not supported.');
  function freeze(value,depth=0) {
    if(depth>LIMITS.depth)fail('RESOURCE_LIMIT','Expression tree is too deep.');
    if(value&&typeof value==='object') {for(const entry of Object.values(value))freeze(entry,depth+1);Object.freeze(value);}
  }
  freeze(ast);return ast;
}

export function createContext({precision=50}={}) {
  if(!Number.isInteger(precision)||precision<LIMITS.minPrecision||precision>LIMITS.maxPrecision)fail('PRECISION_LIMIT',`Choose ${LIMITS.minPrecision}–${LIMITS.maxPrecision} significant digits. This is a computation budget, not a time limit.`);
  const D=Decimal.clone({precision,rounding:Decimal.ROUND_HALF_EVEN,maxE:9e15,minE:-9e15,toExpNeg:-12,toExpPos:21});
  const G=D.clone({precision:precision+16});
  const piGuard=G.acos(-1),pi=new D(piGuard.toString()).toSignificantDigits(precision),e=new D(1).exp();
  function value(input) {
    if(typeof input==='string') {
      if(input.length>LIMITS.characters||!SIGNED_NUMERIC.test(input))fail('INVALID_NUMBER','Numeric values must be finite decimal strings, optionally in scientific notation.');
    } else if(typeof input==='number') {
      if(!Number.isFinite(input))fail('NON_FINITE','Non-finite values are not finite-domain samples.');
    } else if(!(input instanceof Decimal))fail('INVALID_NUMBER','Parameters must be decimal strings or finite numbers.');
    let result;
    try {result=new D(input);}catch(error){fail('INVALID_NUMBER',error.message);}
    if(!result.isFinite())fail('NUMERICAL_RANGE','Value is outside the decimal implementation’s representable exponent range.');
    const source=typeof input==='string'?input:String(input);
    if(result.isZero()&&/[1-9]/.test(source.split(/[eE]/)[0]))fail('UNDERFLOW','A nonzero input underflowed; it was not replaced by zero.');
    return result;
  }
  const ensure=result=>{
    if(result.isNaN())fail('DOMAIN','Expression is undefined in this real-valued domain.');
    if(!result.isFinite())fail('OVERFLOW','Expression exceeded the representable decimal range.');
    return result;
  };
  function add(a,b) {
    const result=ensure(a.plus(b));
    if(!a.isZero()&&!b.isZero()&&(result.eq(a)||result.eq(b)))fail('PRECISION_LOSS','A nonzero addend was lost at the configured precision; increase precision or reformulate the expression.');
    return result;
  }
  function power(a,b) {
    if(a.isZero()&&b.isZero())fail('UNDEFINED','0^0 is undefined in this laboratory.');
    if(a.isZero()&&b.isNegative())fail('DIVISION_BY_ZERO','Zero cannot be raised to a negative power.');
    if(a.isNegative()&&!b.isInteger())fail('DOMAIN','A negative base with a noninteger exponent is outside the real-valued domain.');
    const result=ensure(a.pow(b));
    if(!a.isZero()&&result.isZero())fail('UNDERFLOW','Power underflowed; no zero value was substituted.');
    return result;
  }
  function trig(name,x) {
    if(x.e>precision-16||x.e+precision+20>1000)fail('PRECISION_LIMIT','Unreduced trigonometric phase exceeds the configured reliable precision. Increase precision or use sinpi/cospi with an exactly reducible period.');
    if(name==='tan'&&x.cos().abs().lt(new D(10).pow(12-precision)))fail('PRECISION_LIMIT','tan is at or too near a pole to resolve reliably at this precision; no finite substitute is returned.');
    return ensure(x[name]());
  }
  function periodic(name,x) {
    const r=new G(x.toString()).mod(2);
    if(r.isInteger())return new D(name==='sinpi'?0:r.abs().eq(1)?-1:1);
    if(r.abs().eq('.5')||r.abs().eq('1.5')) {
      if(name==='cospi')return new D(0);
      return new D(r.eq('.5')||r.eq('-1.5')?1:-1);
    }
    const result=r.times(piGuard)[name==='sinpi'?'sin':'cos']();
    return ensure(new D(result.toString()).toSignificantDigits(precision));
  }
  function call(name,args) {
    const x=args[0],y=args[1];
    if(['sin','cos','tan'].includes(name))return trig(name,x);
    if(['sinpi','cospi'].includes(name))return periodic(name,x);
    if(['asin','acos'].includes(name)&&x.abs().gt(1))fail('DOMAIN',`${name} requires an argument between −1 and 1.`);
    if(name==='sqrt'&&x.isNegative())fail('DOMAIN','sqrt requires a nonnegative real argument.');
    if(['ln','log','log10'].includes(name)&&!x.gt(0))fail('DOMAIN',`${name} requires a positive argument.`);
    if(name==='log'&&y&&(!y.gt(0)||y.eq(1)))fail('DOMAIN','A logarithm base must be positive and different from 1.');
    if(name==='atan2'&&x.isZero()&&y.isZero())fail('UNDEFINED','atan2(0, 0) has no defined direction.');
    if(name==='pow')return power(x,y);
    if(name==='min')return D.min(...args);
    if(name==='max')return D.max(...args);
    if(name==='atan2')return D.atan2(x,y);
    if(name==='log')return y?x.log(y):x.ln();
    if(name==='log10')return x.log(10);
    if(name==='exp'&&x.abs().gt('2.072326583694641e16'))fail(x.isNegative()?'UNDERFLOW':'OVERFLOW','Exponential exceeds the decimal implementation’s representable range.');
    const result=ensure(x[name]());
    if(name==='exp'&&result.isZero())fail('UNDERFLOW','Exponential underflowed; no zero value was substituted.');
    return result;
  }
  function execute(ast,variables) {
    if(!variables||typeof variables!=='object'||Array.isArray(variables))fail('INVALID_PARAMETERS','Variables must be a named parameter object.');
    let operations=0;
    const boolean=condition=>new D(condition?1:0);
    function run(node) {
      if(++operations>LIMITS.operations)fail('RESOURCE_LIMIT','Expression evaluation budget exceeded.');
      if(node.type==='number')return value(node.value);
      if(node.type==='identifier') {
        if(node.name==='pi')return new D(pi);
        if(node.name==='e')return new D(e);
        if(node.name==='true')return new D(1);
        if(node.name==='false')return new D(0);
        const property=Object.getOwnPropertyDescriptor(variables,node.name);
        if(!property)fail('UNKNOWN_VARIABLE',`No value was provided for ${node.name}.`);
        if(!Object.hasOwn(property,'value'))fail('INVALID_PARAMETERS','Accessor properties are not allowed as mathematical parameters.');
        return value(property.value);
      }
      if(node.type==='unary') {const x=run(node.argument);return node.operator==='-'?x.neg():node.operator==='!'?boolean(x.isZero()):x;}
      if(node.type==='conditional')return run(run(node.condition).isZero()?node.alternate:node.consequent);
      if(node.type==='call') {
        if(node.name==='if')return run(run(node.args[0]).isZero()?node.args[2]:node.args[1]);
        return call(node.name,node.args.map(run));
      }
      const a=run(node.left);
      if(node.operator==='&&')return a.isZero()?new D(0):boolean(!run(node.right).isZero());
      if(node.operator==='||')return !a.isZero()?new D(1):boolean(!run(node.right).isZero());
      const b=run(node.right);
      switch(node.operator) {
        case '+':return add(a,b);
        case '-':return add(a,b.neg());
        case '*': {const result=ensure(a.times(b));if(!a.isZero()&&!b.isZero()&&result.isZero())fail('UNDERFLOW','Multiplication underflowed.');return result;}
        case '/':if(b.isZero())fail('DIVISION_BY_ZERO','Division by zero.');{const result=ensure(a.div(b));if(!a.isZero()&&result.isZero())fail('UNDERFLOW','Division underflowed.');return result;}
        case '%':if(b.isZero())fail('DIVISION_BY_ZERO','Remainder by zero.');return ensure(a.mod(b));
        case '^':return power(a,b);
        case '<':return boolean(a.lt(b));case '<=':return boolean(a.lte(b));case '>':return boolean(a.gt(b));case '>=':return boolean(a.gte(b));case '==':return boolean(a.eq(b));case '!=':return boolean(!a.eq(b));
        default:fail('SYNTAX','Unsupported operation.');
      }
    }
    try{return ensure(run(ast));}catch(error){if(error instanceof MathError)throw error;fail(/precision limit/i.test(error.message)?'PRECISION_LIMIT':'NUMERICAL_ERROR',error.message);}
  }
  function compile(expression) {
    const ast=parseExpression(expression);
    return Object.freeze({ast,evaluate:(variables={})=>execute(ast,variables)});
  }
  return Object.freeze({D,precision,compile,evaluate:(expression,variables={})=>compile(expression).evaluate(variables),limits:LIMITS});
}
