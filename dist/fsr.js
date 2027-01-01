/* @pmndrs/upscaler 0.6.2 and @pmndrs/downsampler 0.1.1, MIT, see THIRD-PARTY-LICENSES.txt. Follows the design of AMD FidelityFX Super Resolution 3, bundled for this game */
function q(i){let e=[];return i.forEach((t,r)=>{if(t==="argmin"||t==="argmax")e.push({key:r,kind:t,payload:[]});else if(t==="payload"){let s=e[e.length-1],o=s===void 0?-1:s.payload.length>0?s.payload[s.payload.length-1]:s.key;if(s===void 0||o!==r-1)throw new Error(`downsampler: a 'payload' channel (${r}) must follow an 'argmin' or 'argmax' key, or another payload of it; got ${JSON.stringify(i)}.`);s.payload.push(r)}}),e}var de=["x","y","z","w"],Xe=`struct DsWide {
	lo: vec4f,
	hi: vec4f,
}
`;function pe(i,{type:e,channel:t,build:r},s){let o=q(i);if(o.length===0)return null;let n="",l=new Map;o.forEach((d,u)=>{let f=(c,p)=>`	if (${t("a",c)} != ${t("b",c)}) { return ${t("a",c)} ${p?"<":">"} ${t("b",c)}; }
`;n+=`// ${d.kind} of channel ${d.key}, carrying channel${d.payload.length===1?"":"s"} ${d.payload.join(", ")||"(none)"}: ties go to the smaller payload, in channel order.
fn ds_wins${u}(a: ${e}, b: ${e}) -> bool {
${f(d.key,d.kind==="argmin")}${d.payload.map(c=>f(c,!0)).join("")}	return true;
}
`;for(let c of[d.key,...d.payload])l.set(c,`w${u}`)});let h=i.map((d,u)=>l.has(u)?`select(${t("b",u)}, ${t("a",u)}, ${l.get(u)})`:s(u));return`${n}fn ds_combine(a: ${e}, b: ${e}) -> ${e} {
${o.map((d,u)=>`	let w${u} = ds_wins${u}(a, b);
`).join("")}	return ${r(h)};
}
`}function fe(i){return i===4?{channels:i,type:"vec4f",declarations:"",channel:(e,t)=>`${e}.${de[t]}`,build:e=>`vec4f(${e.join(", ")})`,halves:e=>[e],join:e=>e[0]}:{channels:i,type:"DsWide",declarations:Xe,channel:(e,t)=>`${e}.${t<4?"lo":"hi"}.${de[t%4]}`,build:e=>`DsWide(vec4f(${e.slice(0,4).join(", ")}), vec4f(${e.slice(4).join(", ")}))`,halves:e=>[`${e}.lo`,`${e}.hi`],join:e=>`DsWide(${e.join(", ")})`}}var Ye={load:"fn load( texel: vec2i, layer: u32 ) -> vec4f",store:"fn store( level: u32, texel: vec2i, layer: u32, value: vec4f )",size:"fn size() -> vec2u",finish:"fn finish( value: vec4f, weight: f32 )"};function Ke(i,e,t=Ye[i]){if(e!==void 0&&(typeof e!="string"||!new RegExp(`\\bfn\\s+${i}\\s*\\(`).test(e)))throw new Error(`downsampler: the ${i} hook must be WGSL defining \`${t}\`.`)}function me(i,e={}){for(let[t,r]of Object.entries(i))Ke(t,r,e[t])}function ge(i,e){return(new RegExp(`\\bfn\\s+${e}\\s*\\(([^)]*)\\)`).exec(i)?.[1]??"").split(",").filter(r=>r.trim()!=="").length}function _e(i){if(i===void 0)return;let{wgsl:e,entries:t}=i??{};if(typeof e!="string")throw new Error("downsampler: bindings must be WGSL declarations for @group(1).");if(!Array.isArray(t))throw new Error("downsampler: bindings need the layout entries of their @group(1) declarations.")}var Je=["sum","average","min","max","weight","weighted","argmin","argmax","payload"],Qe=new Set(["min","max","argmin","argmax","payload"]),I=16,B=I*I,ve=4;function xe(i="average",e){if(e!==void 0&&e!==4&&e!==8)throw new Error(`downsampler: channels must be 4 or 8, got ${JSON.stringify(e)}.`);let t=i==="minmax"?Array.from({length:e??4},(s,o)=>o%2===0?"min":"max"):typeof i=="string"?Array(e??4).fill(i):Array.from(i);if(t.length!==4&&t.length!==8)throw new Error("downsampler: a scalar reduction takes one op or four (one per channel; eight for 8-channel accumulators).");if(e!==void 0&&t.length!==e)throw new Error(`downsampler: ${t.length} scalar ops, but channels is ${e}.`);for(let s of t)if(!Je.includes(s))throw new Error(`downsampler: unknown scalar op ${JSON.stringify(s)}.`);let r=t.filter(s=>s==="weight").length;if(r>1)throw new Error("downsampler: at most one channel can be the weight.");if(r===0&&t.includes("weighted"))throw new Error('downsampler: "weighted" channels need a "weight" channel.');return q(t),t}function ye(i){return i.indexOf("weight")}function be(i){return!Qe.has(i)}var Lr=2**-24;function ee({load:i,finish:e,dimension:t="2d",combineOnly:r=!1}){let s=GPUShaderStage.COMPUTE,o=[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,buffer:{type:"storage"}}];return i===void 0&&!r&&o.push({binding:2,visibility:s,texture:{sampleType:"unfilterable-float",viewDimension:t}}),e===void 0&&o.push({binding:3,visibility:s,buffer:{type:"storage"}}),o}function te(i={}){let{load:e,finish:t,bindings:r,dimension:s="2d",splat:o=!1,block:n=ve}=i,l=xe(i.reduction,i.channels);if(![1,2,4,8].includes(n))throw new Error("downsampler: block must be 1, 2, 4 or 8.");me({load:e,finish:t}),_e(r);let h=ye(l),d=I*n,u=s==="2d-array",f=fe(l.length),{type:c,channel:p,build:g,halves:y,join:w,declarations:E}=f,C=l.length===8&&e===void 0,R=_=>`vec4<bool>(${l.slice(_,_+4).map(m=>be(m)).join(", ")})`,x=`${E}struct DsParams {
	size: vec2u,
	firstLayer: u32,
	groupsX: u32,
	partialCount: u32,
	count: u32,
}
struct DsResult {
	value: ${c},
	weight: f32,
}
@group(0) @binding(0) var<uniform> ds_params: DsParams;
@group(0) @binding(1) var<storage, read_write> ds_partials: array<${c}>;
var<workgroup> ds_slots: array<${c}, ${B}>;
`;e===void 0&&!C&&(x+=`@group(0) @binding(2) var ds_source: texture_2d${u?"_array":""}<f32>;
fn load(texel: vec2i, layer: u32) -> vec4f {
	return textureLoad(ds_source, texel${u?", i32(layer)":""}, 0)${o?".xxxx":""};
}
`),t===void 0&&(x+=`@group(0) @binding(3) var<storage, read_write> ds_output: array<DsResult>;
`),r!==void 0&&(x+=`
${r.wgsl}
`),e!==void 0&&(x+=`
${e}
`),t!==void 0&&(x+=`
${t}
`);let U=l.map((_,m)=>_==="min"?`min(${p("a",m)}, ${p("b",m)})`:_==="max"?`max(${p("a",m)}, ${p("b",m)})`:`${p("a",m)} + ${p("b",m)}`),F=R(0),j=l.map((_,m)=>_==="weighted"?`${p("v",m)} * ${p("v",h)}`:p("v",m)),$=(_,m)=>w(_.map((G,A)=>`select(${G}, vec4f(0), ${R(4*A)} & vec4<bool>(${m}))`));x+=`
${pe(l,f,_=>U[_])??`fn ds_combine(a: ${c}, b: ${c}) -> ${c} {
	return ${g(U)};
}
`}`,C||(x+=l.length===4?`
// Sum-like channels of off-image texels contribute 0; min and max see the
// clamped (in-image) texel, a harmless duplicate.
fn ds_term(texel: vec2u, layer: u32) -> vec4f {
	let inside = all(texel < ds_params.size);
	let v = load(vec2i(min(texel, ds_params.size - vec2u(1))), layer);
	return select(vec4f(${j.join(", ")}), vec4f(0), ${F} & vec4<bool>(!inside));
}
`:`
// Sum-like channels of off-image texels contribute 0; min and max see the
// clamped (in-image) texel, a harmless duplicate.
fn ds_term(texel: vec2u, layer: u32) -> DsWide {
	let inside = all(texel < ds_params.size);
	let v = load(vec2i(min(texel, ds_params.size - vec2u(1))), layer);
	return ${$([`vec4f(${j.slice(0,4).join(", ")})`,`vec4f(${j.slice(4).join(", ")})`],"!inside")};
}
`),x+=`
// Stride-halving tree over the workgroup's 256 slots; the total ends in slot 0.
fn ds_tree(index: u32) {
	for (var stride = ${B/2}u; stride > 0u; stride >>= 1u) {
		workgroupBarrier();
		if (index < stride) { ds_slots[index] = ds_combine(ds_slots[index], ds_slots[index + stride]); }
	}
	workgroupBarrier();
}
`,C||(x+=`
@compute @workgroup_size(${I}, ${I})
fn partials(@builtin(local_invocation_id) local: vec3u, @builtin(local_invocation_index) index: u32, @builtin(workgroup_id) group: vec3u) {
	let origin = group.xy * ${d}u + local.xy;
	let layer = ds_params.firstLayer + group.z;
`);let v=[];if(!C)for(let _=0;_<n;_++)for(let m=0;m<n;m++){let G=`v${_*n+m}`;x+=`	let ${G} = ds_term(origin + vec2u(${m*I}u, ${_*I}u), layer);
`,v.push(G)}for(let _=0;!C&&v.length>1;_++){let m=v.length/2,G=v.slice(0,m).map((A,qe)=>`t${_}_${qe}`);for(let A=0;A<m;A++)x+=`	let ${G[A]} = ds_combine(${v[A]}, ${v[A+m]});
`;v=G}let M=t!==void 0&&ge(t,"finish")>=3?", ds_params.firstLayer + group.z":"",H=l.map((_,m)=>_==="average"?`${p("total",m)} / f32(ds_params.count)`:_==="weighted"?`select(${p("total",m)} / weight, 0.0, weight == 0.0)`:p("total",m));return C||(x+=`	ds_slots[index] = ${v[0]};
	ds_tree(index);
	if (index == 0u) { ds_partials[group.z * ds_params.partialCount + group.y * ds_params.groupsX + group.x] = ds_slots[0]; }
}
`),x+=`
@compute @workgroup_size(${B})
fn combine(@builtin(local_invocation_index) index: u32, @builtin(workgroup_id) group: vec3u) {
	let n = ds_params.partialCount;
	let base = group.z * n;
${l.length===4?`	var value = select(ds_partials[base + min(index, n - 1u)], vec4f(0), ${F} & vec4<bool>(index >= n));`:`	let first = ds_partials[base + min(index, n - 1u)];
	var value = ${$(y("first"),"index >= n")};`}
	for (var i = index + ${B}u; i < n; i += ${B}u) { value = ds_combine(value, ds_partials[base + i]); }
	ds_slots[index] = value;
	ds_tree(index);
	if (index == 0u) {
		let total = ds_slots[0];
		let weight = ${h>=0?p("total",h):"f32(ds_params.count)"};
		let result = ${g(H)};
		${t!==void 0?`finish(result, weight${M});`:"ds_output[group.z] = DsResult(result, weight);"}
	}
}
`,x}var Ze=Object.defineProperty,et=(i,e,t)=>e in i?Ze(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,a=(i,e,t)=>et(i,typeof e!="symbol"?e+"":e,t),ie=class extends Error{constructor(e="Upscaler",t="preparing"){super(t==="device-lost"?"@pmndrs/upscaler: GPU device lost; recreate the renderer and "+e+" before dispatch.":"@pmndrs/upscaler: "+(e==="MomentsPass"?"await MomentsPass.init() after configure() before dispatch().":"await init() (or prepare()) after configure() before dispatch.")+" Initialization is asynchronous; migrate the old immediate-dispatch pattern."),a(this,"code","UPSCALER_NOT_READY"),this.surface=e,this.reason=t,this.name="UpscalerNotReadyError"}},we=new WeakSet;function ue(i,e,t="preparing"){let r=new ie(e,t);return we.has(i)||(we.add(i),console.warn(r.message)),r}function Se(i,e){let t=0,r=1/e,s=i;for(;s>0;)t+=s%e*r,s=Math.floor(s/e),r/=e;return t}function Te(i){let e=[];for(let t=1;t<=i;t++)e.push([Se(t,2)-.5,Se(t,3)-.5]);return e}function Y(i){return Math.max(1,Math.round(8*i*i))}var se=class{constructor(e){a(this,"_sequence"),a(this,"_index",0),this._sequence=Te(Y(e))}get phaseCount(){return this._sequence.length}get phaseIndex(){return this._index}get current(){return this._sequence[this._index%this._sequence.length]}get previous(){let e=(this._index+this._sequence.length-1)%this._sequence.length;return this._sequence[e]}advance(){this._index=(this._index+1)%this._sequence.length}retreat(){this._index=(this._index+this._sequence.length-1)%this._sequence.length}reset(){this._index=0}setRatio(e){this._sequence=Te(Y(e)),this._index=0}},Ce=new WeakMap,tt=4;function rt(i){let e=Ce.get(i);if(e)return e;e={modules:new Map,pipelines:new Map,queue:[],active:0,lost:!1},Ce.set(i,e);let t=e;return i.lost.then(()=>{t.lost=!0,t.modules.clear(),t.pipelines.clear();for(let r of t.queue.splice(0))r()}),e}function Ie(i,e,t,r){let s=rt(i);if(s.lost)return Promise.reject(new Error("@pmndrs/upscaler: GPU device lost."));let o=r.entryPoint??"main",n=r.layout??"auto",l=Object.fromEntries(Object.entries(r.constants??{}).sort(([f],[c])=>f.localeCompare(c))),h=JSON.stringify([t,o,r.layoutKey??"auto",Object.entries(l).map(([f,c])=>[f,typeof c,Object.is(c,-0)?"-0":String(c)])]),d=s.pipelines.get(h);if(d)return d;let u=new Promise((f,c)=>{let p=()=>{if(s.lost){c(new Error("@pmndrs/upscaler: GPU device lost."));return}s.active++,(async()=>{var g;try{let y=s.modules.get(t);y||(y=i.createShaderModule({label:`upscale-${e}`,code:t}),s.modules.set(t,y));let w=await i.createComputePipelineAsync({label:`upscale-${e}`,layout:n,compute:{module:y,entryPoint:o,constants:l}});if(s.lost)throw new Error("@pmndrs/upscaler: GPU device lost.");f(w)}catch(y){c(y)}finally{s.active--,s.lost||(g=s.queue.shift())==null||g()}})()};s.active<tt?p():s.queue.push(p)});return s.pipelines.set(h,u),u.catch(()=>{s.pipelines.get(h)===u&&s.pipelines.delete(h),s.modules.delete(t)}),u}function it(i,e,t,r){return Ie(i,e,t,r)}var Oe=class ae{constructor(e,t,r,s={}){a(this,"label"),a(this,"pipeline"),a(this,"metadata"),a(this,"_device"),this._device=e,this.label=t,this.metadata=Object.freeze({shaderKey:s.shaderKey??`baseline:${t}`,constants:Object.freeze({...s.constants}),assembledChunks:Object.freeze([...s.assembledChunks??[]])}),this.pipeline=r}static async create(e,t,r,s={}){let o={...s,constants:{...s.constants},assembledChunks:[...s.assembledChunks??[]]};return new ae(e,t,await Ie(e,t,r,o),o)}createBindGroup(e){return this._device.createBindGroup({label:`upscale-${this.label}`,layout:this.pipeline.getBindGroupLayout(0),entries:e.map((t,r)=>({binding:r,resource:t}))})}dispatch(e,t,r,s){let o=ae.WORKGROUP_SIZE;e.setPipeline(this.pipeline),e.setBindGroup(0,t),e.dispatchWorkgroups(Math.ceil(r/o),Math.ceil(s/o))}};a(Oe,"WORKGROUP_SIZE",8);var st=Oe,De=class ne{constructor(e,t="upscale-constants"){a(this,"buffer"),a(this,"_data",new ArrayBuffer(ne.SIZE)),a(this,"_f32",new Float32Array(this._data)),a(this,"_u32",new Uint32Array(this._data)),a(this,"_device"),this._device=e,this._u32[23]=32,this.buffer=e.createBuffer({label:t,size:ne.SIZE,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}setRenderSize(e,t){this._f32[0]=e,this._f32[1]=t,this._f32[4]=1/e,this._f32[5]=1/t}setDisplaySize(e,t){this._f32[2]=e,this._f32[3]=t,this._f32[6]=1/e,this._f32[7]=1/t}setJitter(e,t,r,s){this._f32[8]=e,this._f32[9]=t,this._f32[10]=r,this._f32[11]=s}setMotionScale(e,t){this._f32[12]=e,this._f32[13]=t}setDepthNearFar(e,t){this._f32[14]=e,this._f32[15]=t}setSharpness(e){this._f32[16]=e}setMaxAccumulation(e){this._f32[17]=e}setExposure(e){this._f32[18]=e}setDeltaTime(e){this._f32[19]=e}setFlags(e){this._u32[20]=e}setFrameIndex(e){this._u32[21]=e}setDebugMode(e){this._u32[22]=e}upload(){this._device.queue.writeBuffer(this.buffer,0,this._data)}dispose(){this.buffer.destroy()}};a(De,"SIZE",256);var re=De,Pe=1,at=2,nt=4,ot=8,lt=32,ut=64,ct=128,ht=256,dt=512,pt=1024;var ft=4096,P=`
struct FsrConstants {
    renderSize      : vec2f,  // offset  0 \u2014 jittered render resolution (px)
    displaySize     : vec2f,  // offset  8 \u2014 output resolution (px)
    renderSizeInv   : vec2f,  // offset 16
    displaySizeInv  : vec2f,  // offset 24
    jitter          : vec2f,  // offset 32 \u2014 current sub-pixel offset (render px, top-left origin)
    jitterPrev      : vec2f,  // offset 40
    motionScale     : vec2f,  // offset 48 \u2014 NDC velocity delta -> UV delta (0.5, -0.5)
    depthNearFar    : vec2f,  // offset 56 \u2014 camera near/far for linearization
    sharpness       : f32,    // offset 64 \u2014 RCAS attenuation 0..1 (1 = sharpest)
    maxAccumulation : f32,    // offset 68 \u2014 max history sample count
    exposure        : f32,    // offset 72 \u2014 pre-exposure before invertible tonemap
    deltaTime       : f32,    // offset 76 \u2014 seconds
    flags           : u32,    // offset 80 \u2014 FLAG_* bits
    frameIndex      : u32,    // offset 84
    debugMode       : u32,    // offset 88 \u2014 DebugView
    _pad            : u32,    // offset 92
}
@group(0) @binding(0) var<uniform> C : FsrConstants;

const FLAG_RESET : u32 = 1u;
const FLAG_REVERSED_DEPTH : u32 = 2u;
const FLAG_PERSPECTIVE : u32 = 4u;
const FLAG_INPUT_REINHARD : u32 = 8u;
const FLAG_INPUT_DISPLAY : u32 = 16u;
const FLAG_LOCKS : u32 = 32u;
const FLAG_AUTO_EXPOSURE : u32 = 64u;
const FLAG_SHADING_CHANGE : u32 = 128u;
const FLAG_REACTIVE : u32 = 256u;
const FLAG_RCAS_DENOISE : u32 = 512u;
const FLAG_EXTERNAL_EXPOSURE : u32 = 1024u;

fn hasFlag(bit : u32) -> bool { return (C.flags & bit) != 0u; }
`,mt=`
fn rn16(v : vec4f) -> vec4f {
    let c = clamp(v, vec4f(-65504.0), vec4f(65504.0));
    let u = bitcast<vec4u>(c);
    let a = u & vec4u(0x7fffffffu);
    let normal = bitcast<vec4f>((u & vec4u(0x80000000u)) | ((a + vec4u(0xfffu) + ((a >> vec4u(13u)) & vec4u(1u))) & vec4u(0xffffe000u)));
    let tiny = round(c * 16777216.0) * (1.0 / 16777216.0);
    return select(select(normal, tiny, a < vec4u(0x38800000u)), c, a >= vec4u(0x7f800000u));
}
`,N=`
fn luma(c : vec3f) -> f32 {
    return dot(c, vec3f(0.2126, 0.7152, 0.0722));
}

fn rgbToYCoCg(c : vec3f) -> vec3f {
    return vec3f(
         0.25 * c.r + 0.5 * c.g + 0.25 * c.b,
         0.5  * c.r             - 0.5  * c.b,
        -0.25 * c.r + 0.5 * c.g - 0.25 * c.b,
    );
}

fn yCoCgToRgb(c : vec3f) -> vec3f {
    return vec3f(
        c.x + c.y - c.z,
        c.x       + c.z,
        c.x - c.y - c.z,
    );
}
`,ce=`
fn tonemapInvertible(c : vec3f) -> vec3f {
    return c / (1.0 + max(max(c.r, c.g), max(c.b, 0.0)));
}

fn tonemapInvert(c : vec3f) -> vec3f {
    let m = min(max(max(c.r, c.g), max(c.b, 0.0)), 0.999);
    return c / (1.0 - m);
}
`,gt=`
fn linearizeDepth(d : f32) -> f32 {
    let near = C.depthNearFar.x;
    let far = C.depthNearFar.y;
    if (!hasFlag(FLAG_PERSPECTIVE)) {
        let t = select(d, 1.0 - d, hasFlag(FLAG_REVERSED_DEPTH));
        return near + t * (far - near);
    }
    if (hasFlag(FLAG_REVERSED_DEPTH)) {
        return (far * near) / (near + d * (far - near));
    }
    return (far * near) / (far - d * (far - near));
}
`;function b(...i){let e=new Set,t=[];for(let r of i){let s=r.trim();s.length===0||e.has(s)||(e.add(s),t.push(s))}return t.join(`

`)+`
`}var K=P.replace("_pad            : u32,    // offset 92","exposureTaps    : u32,    // offset 92 \u2014 fixed metering grid, uniform loop bound"),W=`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var linearSampler : sampler;
@group(0) @binding(3) var prevExposure : texture_2d<f32>;
@group(0) @binding(4) var exposureOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var externalExposure : texture_2d<f32>;
@group(0) @binding(6) var hostPreExposure : texture_2d<f32>;
@group(0) @binding(7) var resetSignal : texture_2d<f32>;

// 32\xD732 = 1024 bilinear taps across the whole frame \u2014 a coarse but stable
// average for exposure (each tap already averages 4 texels).
const EXPOSURE_TAPS : u32 = 32u;
// Middle-grey target: the exposure maps average scene luma to this.
const EXPOSURE_KEY : f32 = 0.18;
// Clamp so a pitch-black or fully blown-out frame can't drive exposure to
// infinity/zero and destabilize the accumulation it is meant to steady.
const EXPOSURE_MIN : f32 = 0.02;
// The brightening cap is also the dark-scene highlight ceiling. History is
// stored in f16 as x/(1+x), x the pre-exposed color, and tonemapInvert clamps
// at 0.999: nothing resolves above 999 / exposure, and below that a stored
// value moves in relative steps of ~(1 + x)/2048. A mostly-black frame drives the
// log-average to its floor, so the old cap (80) put every highlight above
// ~12.5 linear on the ceiling and averaged sub-pixel ones to the same value
// whatever their brightness (issue #49). 8 (three stops) lifts the ceiling to
// ~125 and stays above every bench scene's metered target (2.4\u20136.8), so
// ordinary scenes are unchanged. Highlights can't key the exposure instead:
// the 32\xD732 taps miss small and sub-pixel lights. See bench/docs/NEXT-STEPS.md.
const EXPOSURE_MAX : f32 = 8.0;
// Eye-adaptation rate (per second) toward the target exposure.
const ADAPT_SPEED : f32 = 2.5;
// Adaptation dead-band, in stops. The metering taps read the JITTERED input, so
// on a still scene the log-average wobbles with the jitter phase (edges and
// sub-pixel detail land on different texels each phase). Easing toward that
// moving target re-conditions the stored history every frame (plus f16 storage
// rounding of the exposure itself), which reads as low-level contour shimmer
// across smooth gradients. Holding the stored exposure exactly while the target
// stays within 1/16 stop (~4.4%) freezes a still scene's conditioning
// bit-for-bit; genuine lighting changes are far larger and adapt as before.
// Exposure is divided back out before display, so resting up to 1/16 stop off
// target changes nothing visible.
const ADAPT_DEADBAND_STOPS : f32 = 0.0625;
`,J=`    // Meter host-invariantly (FSR2 divides pre-exposure out of every input
    // load): the app already metered what it baked in, so a host pre-exposure
    // step must not send auto-exposure re-adapting \u2014 that multi-frame
    // conditioning drift would desynchronize history from the current frame
    // and read as a full-screen shading change.
    let hostRaw = textureLoad(hostPreExposure, vec2i(0), 0).r;
    let host = select(1.0, hostRaw, hostRaw > 0.0);
    let avgLum = exp2(logSum / f32(EXPOSURE_TAPS * EXPOSURE_TAPS)) / host;

    let targetExposure = clamp(EXPOSURE_KEY / max(avgLum, 1.0e-4), EXPOSURE_MIN, EXPOSURE_MAX);

    // This frame's resolved reset: the CPU flag or the app's GPU signal.
    let reset = hasFlag(FLAG_RESET) || textureLoad(resetSignal, vec2i(0), 0).r > 0.5;

    // Ease toward the target for eye-adaptation; snap on reset so a stale value
    // doesn't slowly fade in after a camera cut / resize.
    let prev = textureLoad(prevExposure, vec2i(0), 0).r;
    var exposure = targetExposure;
    if (!reset && prev > 0.0) {
        exposure = prev;
        if (abs(log2(targetExposure / prev)) > ADAPT_DEADBAND_STOPS) {
            let rate = clamp(1.0 - exp2(-C.deltaTime * ADAPT_SPEED), 0.0, 1.0);
            exposure = prev + (targetExposure - prev) * rate;
        }
    }

    // Manual override: when auto-exposure is off, publish the fixed setting so
    // downstream passes read exposure from one place regardless of mode.
    exposure = select(C.exposure, exposure, hasFlag(FLAG_AUTO_EXPOSURE));

    // App-supplied exposure wins over both: a pipeline that already computes
    // exposure (its own metering pass) feeds it here, and every downstream
    // pass keeps reading this one 1\xD71 value. That includes the shading-change
    // detector, which scales both frames by this conditioning exposure (.r).
    // avgLum (.g) stays our own measurement, but no shader reads it.
    let ext = textureLoad(externalExposure, vec2i(0), 0).r;
    exposure = select(exposure, ext, hasFlag(FLAG_EXTERNAL_EXPOSURE));

    // Host pre-exposure rides along in .b: 0 (the dummy) means "not supplied"
    // and publishes as 1.0 so the accumulate-side ratio correction is inert.
    // .a is the resolved reset, read by shading change and accumulate.
    textureStore(exposureOut, vec2i(0), vec4f(exposure, avgLum, host, select(0.0, 1.0, reset)));
}
`,_t=b(K,N,W+`
// Lanes per axis of the 8\xD78 workgroup that shares the metering grid.
const EXPOSURE_LANES : u32 = 8u;
// One partial log-sum per lane; the tree below folds them into slot 0.
var<workgroup> laneLogSums : array<f32, 64>;

// Provided exposure (issue #98): with auto-exposure off or an app-supplied
// exposure, the epilogue would override the metered value, so nothing is
// metered. Publishes the epilogue's .r, .b and .a exactly; .g, the metered
// average luma that no shader reads, is 0 for "not metered".
fn publishProvidedExposure() {
    let hostRaw = textureLoad(hostPreExposure, vec2i(0), 0).r;
    let host = select(1.0, hostRaw, hostRaw > 0.0);
    let reset = hasFlag(FLAG_RESET) || textureLoad(resetSignal, vec2i(0), 0).r > 0.5;
    let ext = textureLoad(externalExposure, vec2i(0), 0).r;
    let exposure = select(C.exposure, ext, hasFlag(FLAG_EXTERNAL_EXPOSURE));
    textureStore(exposureOut, vec2i(0), vec4f(exposure, 0.0, host, select(0.0, 1.0, reset)));
}

@compute @workgroup_size(8, 8)
fn main(
    @builtin(global_invocation_id) gid : vec3u,
    @builtin(local_invocation_index) lane : u32,
) {
    // The flags are uniform, so this return leaves the barriers below in
    // uniform control flow. UpscalerCore dispatches this form, not the
    // every-texel reduction, whenever the metering is unused.
    if (!hasFlag(FLAG_AUTO_EXPOSURE) || hasFlag(FLAG_EXTERNAL_EXPOSURE)) {
        if (lane == 0u) { publishProvidedExposure(); }
        return;
    }

    // Geometric mean of luminance (average in log space) resists a few bright
    // pixels dragging the whole exposure, matching FSR2's log-average.
    // The 64 lanes split the 32\xD732 grid: lane (x, y) takes rows y, y + 8, \u2026
    // and in each row columns x, x + 8, x + 16, x + 24, so 16 taps a lane with
    // the serial form's UVs and per-tap math. Only the summation order differs
    // (16-tap lane sums, then a 64-way tree). The row loop keeps the uniform
    // bound that holds DXC's compile time down (docs/windows-followups.md); the
    // column loop is 4 constant steps. gid is the local id: one workgroup runs.
    var logSum = 0.0;
    for (var y = gid.y; y < C.exposureTaps; y = y + EXPOSURE_LANES) {
        for (var i = 0u; i < EXPOSURE_TAPS / EXPOSURE_LANES; i = i + 1u) {
            let x = gid.x + i * EXPOSURE_LANES;
            let uv = (vec2f(f32(x), f32(y)) + 0.5) / f32(EXPOSURE_TAPS);
            let c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;
            logSum = logSum + log2(max(luma(c), 1.0e-4));
        }
    }
    laneLogSums[lane] = logSum;
    workgroupBarrier();
    for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
        if (lane < stride) {
            laneLogSums[lane] = laneLogSums[lane] + laneLogSums[lane + stride];
        }
        workgroupBarrier();
    }

    // Both returns come after the last barrier, which every lane must reach.
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    if (lane != 0u) { return; }
    logSum = laneLogSums[0];

`+J);b(K,N,W+`
@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    // Single-thread reduction \u2014 the other 63 lanes of the lone workgroup idle.
    if (any(gid.xy != vec2u(0u))) { return; }

    // Geometric mean of luminance (average in log space) resists a few bright
    // pixels dragging the whole exposure, matching FSR2's log-average.
    var logSum = 0.0;
    for (var y = 0u; y < C.exposureTaps; y = y + 1u) {
        for (var x = 0u; x < EXPOSURE_TAPS; x = x + 1u) {
            let uv = (vec2f(f32(x), f32(y)) + 0.5) / f32(EXPOSURE_TAPS);
            let c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;
            logSum = logSum + log2(max(luma(c), 1.0e-4));
        }
    }
`+J);var Ge=W.replace(`@group(0) @binding(2) var linearSampler : sampler;
`,""),Ne="exp2(logSum / f32(EXPOSURE_TAPS * EXPOSURE_TAPS))";if(Ge===W||!J.includes(Ne))throw new Error("luminancePyramid.ts: every-texel metering no longer matches the production head or epilogue.");var vt=b(K,N,Ge).replaceAll("@group(0)","@group(1)"),xt=`
fn load(texel : vec2i, layer : u32) -> vec4f {
    let c = textureLoad(inputColor, texel, 0).rgb;
    return vec4f(log2(max(luma(c), 1.0e-4)), 0.0, 0.0, 0.0);
}
`,yt=b(K,N,W).replaceAll("@group(0)","@group(1)"),bt=`
fn load(texel : vec2i, layer : u32) -> vec4f {
    let uv = (vec2f(texel) * 2.0 + 1.0) / vec2f(textureDimensions(inputColor));
    let c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;
    return vec4f(log2(max(luma(c), 1.0e-4)), 0.0, 0.0, 0.0);
}
`;function wt(i=!0){let e=J.replace(Ne,"exp2(logAverage)");return i||(e=e.replace("> ADAPT_DEADBAND_STOPS","> 0.0")),`
fn finish(value : vec4f, weight : f32) {
    let logAverage = value.x;
`+e}var k=4,Ue=[{binding:0,visibility:k,buffer:{type:"uniform"}},{binding:3,visibility:k,texture:{sampleType:"unfilterable-float"}},{binding:4,visibility:k,storageTexture:{access:"write-only",format:"rgba16float"}},{binding:5,visibility:k,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:k,texture:{sampleType:"unfilterable-float"}},{binding:7,visibility:k,texture:{sampleType:"unfilterable-float"}}],St=[...Ue,{binding:1,visibility:k,texture:{sampleType:"unfilterable-float"}}],Tt=[...Ue,{binding:1,visibility:k,texture:{sampleType:"float"}},{binding:2,visibility:k,sampler:{type:"filtering"}}],Be=4,Ee=16*Be,Ct=32,Pt=16,ke=["validation","internal","out-of-memory"];function ze(i){return i==="quad"?Tt:St}function Et(i,e=!0){let t=i==="quad";return{reduction:["average","sum","sum","sum"],block:Be,bindings:{wgsl:t?yt:vt,entries:ze(i)},load:t?bt:xt,finish:wt(e)}}function kt(i,e){let t=Math.ceil(i/Ee),r=Math.ceil(e/Ee);return{groups:[t,r],params:[i,e,0,t,t*r,i*e]}}async function Le(i,e){for(let n of ke)i.pushErrorScope(n);let t,r=null;try{t=e()}catch(n){r=n}let s=[];for(let n=0;n<ke.length;n++)s.push(await i.popErrorScope());if(r)throw r;let o=s.find(Boolean);if(o)throw new Error(`@pmndrs/upscaler: every-texel exposure: ${o.message}`);return t}var Re=new WeakMap,oe=class i{constructor(e,t,r,s,o){a(this,"_size",null),a(this,"_sizing",null),this._device=e,this._form=t,this._layouts=r,this._partials=s,this._combine=o}static async create(e,t,r=!0){let s=Et(t,r),o=te(s),n=Re.get(e);n||Re.set(e,n=new Map);let l=n.get(t);l||(l=await Le(e,()=>{let c=e.createBindGroupLayout({label:"upscale-exposure-every-texel-0",entries:ee(s)}),p=e.createBindGroupLayout({label:"upscale-exposure-every-texel-1",entries:ze(t)}),g=e.createPipelineLayout({label:"upscale-exposure-every-texel",bindGroupLayouts:[c,p]});return{group0:c,group1:p,pipeline:g}}),n.set(t,l));let h=l.pipeline,d=c=>it(e,`exposure-every-texel-${c}`,o,{entryPoint:c,layout:h,layoutKey:`exposure-every-texel-${t}`}),[u,f]=await Promise.all([d("partials"),d("combine")]);return new i(e,t,l,u,f)}get ready(){var e;return((e=this._size)==null?void 0:e.ready)===!0}resize(e,t){var r;let s=this._form==="quad",o=s?Math.ceil(e/2):e,n=s?Math.ceil(t/2):t,l=`${o}x${n}`;if(((r=this._size)==null?void 0:r.key)===l&&this._sizing)return this._sizing;this._releaseSize();let{groups:h,params:d}=kt(o,n),u={key:l,ready:!1,groups:h,params:null,partials:null,group0:null};this._size=u;let f=this._device;return this._sizing=Le(f,()=>{u.params=f.createBuffer({label:"upscale-exposure-every-texel-params",size:Ct,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),f.queue.writeBuffer(u.params,0,new Uint32Array([...d,0,0])),u.partials=f.createBuffer({label:"upscale-exposure-every-texel-partials",size:h[0]*h[1]*Pt,usage:GPUBufferUsage.STORAGE}),u.group0=f.createBindGroup({label:"upscale-exposure-every-texel-0",layout:this._layouts.group0,entries:[{binding:0,resource:{buffer:u.params}},{binding:1,resource:{buffer:u.partials}}]})}).then(()=>{u.ready=!0}),this._sizing}encodePass(e,t){let r=this._size,s=[{binding:0,resource:{buffer:t.constants}},{binding:1,resource:t.color},{binding:3,resource:t.previous},{binding:4,resource:t.next},{binding:5,resource:t.external},{binding:6,resource:t.host},{binding:7,resource:t.reset}];this._form==="quad"&&s.push({binding:2,resource:t.sampler});let o=this._device.createBindGroup({label:"upscale-exposure-every-texel-1",layout:this._layouts.group1,entries:s});e.setBindGroup(0,r.group0),e.setBindGroup(1,o),e.setPipeline(this._partials),e.dispatchWorkgroups(r.groups[0],r.groups[1],1),e.setPipeline(this._combine),e.dispatchWorkgroups(1,1,1)}dispose(){this._releaseSize()}_releaseSize(){var e,t,r,s;(t=(e=this._size)==null?void 0:e.params)==null||t.destroy(),(s=(r=this._size)==null?void 0:r.partials)==null||s.destroy(),this._size=null,this._sizing=null}},le=class X{constructor(e){if(a(this,"ready"),a(this,"_device"),a(this,"_slots",[]),a(this,"_status"),a(this,"_active",null),a(this,"_results",new Map),a(this,"_building",null),a(this,"_samples",[]),a(this,"_nextFrameTag",null),a(this,"_sequence",0),a(this,"_latestCompletedSequence",-1),a(this,"_epoch",0),a(this,"_authoritative",!1),a(this,"_authoritativeError",null),a(this,"_disposed",!1),this._device=e,!e.features.has("timestamp-query")){this._status="unsupported",this.ready=Promise.resolve();return}this._status="pending",e.pushErrorScope("out-of-memory"),e.pushErrorScope("validation");let t=null;try{let o=X.MAX_PASSES*2;for(let n=0;n<X.SLOT_COUNT;n++)this._slots.push({querySet:e.createQuerySet({label:`upscale-timer-${n}`,type:"timestamp",count:o}),resolveBuffer:e.createBuffer({label:`upscale-timer-resolve-${n}`,size:o*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),readBuffer:e.createBuffer({label:`upscale-timer-read-${n}`,size:o*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),labels:[],frameTag:-1,frame:-1,sequence:-1,epoch:0,state:"idle",pending:null})}catch(o){t=o}let r=e.popErrorScope(),s=e.popErrorScope();this.ready=Promise.all([r,s]).then(([o,n])=>{let l=t??o??n;l?this._fail("allocation failed",l):this._status==="pending"&&(this._status="ready")},o=>this._fail("allocation error scope rejected",o))}get enabled(){return this._status==="pending"||this._status==="ready"}setNextFrameTag(e){this._nextFrameTag=e}setAuthoritative(e){if(this._authoritative=e,e&&!this.enabled)throw this._unavailableError()}beginFrame(e){if(this._active=null,this._throwAuthoritativeError(),!this.enabled){if(this._authoritative)throw this._unavailableError();return}if(this._status!=="ready")return;let t=this._slots.find(r=>r.state==="idle");if(!t){if(this._authoritative)throw new Error("No fresh GPU timestamp readback slot is available.");return}t.labels=[],t.frameTag=this._nextFrameTag??this._sequence,t.frame=e??this._sequence,t.sequence=this._sequence++,t.epoch=this._epoch,t.state="encoding",this._nextFrameTag=null,this._active=t}passDescriptor(e){let t=this._active;if(!t)return;if(t.labels.length>=X.MAX_PASSES){if(this._authoritative)throw new Error("GPU timer pass capacity exceeded.");return}let r=t.labels.length;return t.labels.push(e),{querySet:t.querySet,beginningOfPassWriteIndex:r*2,endOfPassWriteIndex:r*2+1}}resolve(e){let t=this._active;if(!t||t.labels.length===0||this._status!=="ready")return;let r=t.labels.length*2;e.resolveQuerySet(t.querySet,0,r,t.resolveBuffer,0),e.copyBufferToBuffer(t.resolveBuffer,0,t.readBuffer,0,r*8)}readback(e=!0){let t=this._active;if(this._active=null,!t)return;if(t.labels.length===0){if(t.state="idle",this._authoritative)throw new Error("Authoritative GPU frame contained no timed passes.");return}let r=[...t.labels],s=t.frameTag,o=t.frame,n=t.sequence,l=t.epoch,h=this._authoritative,d=r.length*2*8;t.state="pending",t.pending=t.readBuffer.mapAsync(GPUMapMode.READ,0,d).then(()=>{let u=new BigUint64Array(t.readBuffer.getMappedRange(0,d)),f=r.map((c,p)=>({label:c,milliseconds:Number(u[p*2+1]-u[p*2])/1e6}));t.readBuffer.unmap(),!(l!==this._epoch||this._disposed)&&(this._samples.push({frameTag:s,sequence:n,passes:f}),!(n<=this._latestCompletedSequence)&&(this._latestCompletedSequence=n,this._collect(o,f,e)))}).catch(u=>{this._disposed||(h&&l===this._epoch&&(this._authoritativeError=u instanceof Error?u:new Error(`Authoritative GPU timestamp readback failed: ${String(u)}`)),this._fail("readback failed",u))}).finally(()=>{t.pending=null,t.state="idle"})}async waitForAvailableSlot(){if(await this.ready,this._throwAuthoritativeError(),!this.enabled){if(this._authoritative)throw this._unavailableError();return}for(;!this._slots.some(e=>e.state==="idle");){let e=this._slots.flatMap(t=>t.pending?[t.pending]:[]);if(e.length===0)throw new Error("GPU timer slots are unavailable without readbacks.");await Promise.race(e),this._throwAuthoritativeError()}}async drain(){if(await this.ready,!this.enabled){this._throwAuthoritativeError();return}for(await this._device.queue.onSubmittedWorkDone();this._slots.some(e=>e.pending);){let e=this._slots.flatMap(t=>t.pending?[t.pending]:[]);await Promise.all(e)}this._throwAuthoritativeError()}takeSamples(){let e=this._samples.sort((t,r)=>t.sequence-r.sequence);return this._samples=[],e}reset(){this._epoch++,this._active=null,this._results=new Map,this._building=null,this._samples=[],this._nextFrameTag=null,this._latestCompletedSequence=-1,this._authoritativeError=null;for(let e of this._slots)e.state==="encoding"&&(e.state="idle"),e.labels=[]}get timings(){return this._results}_collect(e,t,r){(!this._building||this._building.frame!==e)&&(this._building={frame:e,passes:new Map});for(let s of t)this._building.passes.set(s.label,s.milliseconds);r&&(this._results=new Map(this._building.passes))}_throwAuthoritativeError(){if(!this._authoritative||!this._authoritativeError)return;let e=this._authoritativeError;throw this._authoritativeError=null,new Error("Authoritative GPU timestamp readback failed.",{cause:e})}_unavailableError(){return new Error(this._status==="failed"?"Authoritative benchmark timing is unavailable: GPU timer resources failed.":"Authoritative benchmark timing requires timestamp-query support.")}_fail(e,t){if(this._status==="failed"||this._disposed)return;this._status="failed",this._active=null;let r=t&&typeof t.message=="string"?t.message.trim():String(t);console.warn(`@pmndrs/upscaler: GPU timing disabled \u2014 timestamp ${e} (${r}). Rendering is unaffected; gpuTimings will no longer update.`),this._authoritative&&!this._authoritativeError&&(this._authoritativeError=new Error(`GPU timer ${e}: ${r}`)),this._destroySlots()}_destroySlots(){for(let e of this._slots)e.querySet.destroy(),e.resolveBuffer.destroy(),e.readBuffer.destroy();this._slots.length=0}dispose(){this._disposed=!0,this._epoch++,this._active=null,this._destroySlots()}};a(le,"MAX_PASSES",16),a(le,"SLOT_COUNT",8);var Me=le,O=(i=>(i.NativeAA="native-aa",i.Quality="quality",i.Balanced="balanced",i.Performance="performance",i.UltraPerformance="ultra-performance",i))(O||{}),L=(i=>(i[i.None=0]="None",i[i.MotionVectors=1]="MotionVectors",i[i.Disocclusion=2]="Disocclusion",i[i.Depth=3]="Depth",i[i.AccumulationAge=4]="AccumulationAge",i[i.Locks=5]="Locks",i[i.Exposure=6]="Exposure",i[i.ShadingChange=7]="ShadingChange",i[i.Reactivity=8]="Reactivity",i))(L||{}),Lt={[O.NativeAA]:1,[O.Quality]:1.5,[O.Balanced]:1.7,[O.Performance]:2,[O.UltraPerformance]:3};function Rt(i,e,t){return{width:Math.max(1,Math.floor(i/t)),height:Math.max(1,Math.floor(e/t))}}function Fe(i){return Lt[i]}var Mt=b(P,N,ce,mt,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(3) var masks : texture_2d<f32>;
@group(0) @binding(4) var historyIn : texture_2d<f32>;
@group(0) @binding(5) var linearSampler : sampler;
@group(0) @binding(6) var historyOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(7) var locksIn : texture_2d<f32>;
@group(0) @binding(8) var locksOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(9) var exposureTex : texture_2d<f32>;
@group(0) @binding(10) var reactiveMask : texture_2d<f32>;
@group(0) @binding(11) var exposurePrevTex : texture_2d<f32>;
@group(0) @binding(12) var shadingChangeTex : texture_2d<f32>;

const PI : f32 = 3.14159265358979;
// How hard a fully-reactive pixel snaps to the current frame in the blend.
const REACTIVE_STRENGTH : f32 = 0.9;
// Variance-clip gamma: how many standard deviations of the current
// neighborhood the history may stray before being clipped.
const CLIP_GAMMA : f32 = 1.25;

//* Luminance-stability lock tuning (FSR2/3's thin-feature protection).
// A "lock" marks a stable sub-pixel luminance outlier (a wire, a fence
// picket) and shields it from the variance clip that would otherwise drag its
// bright/dark history toward the darker/brighter neighborhood \u2014 the exact
// cause of thin features dimming and shimmering under motion.
const LOCK_DECAY : f32 = 0.08;         // lifetime lost per frame when no feature present
const LOCK_GROW : f32 = 0.5;           // lifetime gained per frame while a feature is present
const LOCK_CONTRAST_LO : f32 = 0.02;   // YCoCg-Y contrast to start treating a pixel as a thin feature
const LOCK_CONTRAST_HI : f32 = 0.12;
const LOCK_PEAK_LO : f32 = 0.6;        // how many neighborhood std-devs marks an outlier
const LOCK_PEAK_HI : f32 = 2.0;
const LOCK_CLAMP_RELAX : f32 = 12.0;   // how much a full lock widens the variance AABB
const LOCK_HISTORY_BOOST : f32 = 0.7;  // how much a full lock favors history in the blend

//* Still-scene convergence relax.
// The variance AABB is built from ONE jitter phase's 3\xD73 taps, so on
// high-frequency content (sub-texel grid lines, moir\xE9 regions) the CONVERGED
// supersampled mean falls outside some phases' boxes \u2014 and because the blend
// stores the clipped history back, the buffer is re-snapped to each phase's
// box forever: the still image never stops churning no matter how small alpha
// gets (measured on Q1: disabling the clip drops the same-phase frame diff
// from 0.18 to 0.005). Where rectification has nothing legitimate to catch \u2014
// no motion, converged history, no disocclusion/shading-change/reactivity \u2014
// widen the box so the converged mean survives; any of those signals returns
// the pixel to full rectification. This is the locks mechanism generalized
// (softly, \xD79 vs the locks' \xD713) from thin features to everywhere.
// Q1-measured (consecutive / same-phase diff): no relax 0.116/0.038 at \xD74,
// 0.112/0.018 at \xD78, rectification fully off 0.109/0.005.
const STILL_CLAMP_RELAX : f32 = 8.0;   // box widening at full stillness + convergence
const STILL_MOTION_LO : f32 = 0.05;    // render-texel motion where the relax starts fading
const STILL_MOTION_HI : f32 = 0.5;     // ...and where it is fully off

//* Shading-change aging (FSR2/3's "luminance instability").
// The detection itself lives in the dedicated signed-difference pyramid pass
// (shadingChange.ts) \u2014 a coarse-mip signal that fires on coherent regional luma
// changes and cancels alias flicker. Where it fires, history is aged so the
// surface re-converges to its new shading instead of ghosting the old.
const SHADING_AGE : f32 = 0.75;        // max fraction of accumulation dropped on a full change

// Lanczos2 kernel (the same window FSR2 uses for its upsample taps).
fn lanczos2(x : f32) -> f32 {
    let ax = abs(x);
    if (ax < 1.0e-4) { return 1.0; }
    if (ax >= 2.0) { return 0.0; }
    let px = PI * ax;
    return 2.0 * sin(px) * sin(px * 0.5) / (px * px);
}

// Catmull-Rom history sampling via 5 bilinear fetches (Jimenez SIGGRAPH'16).
// Bicubic keeps reprojected history crisp where bilinear would smear it.
fn sampleHistoryCatmullRom(uv : vec2f) -> vec4f {
    let samplePos = uv * C.displaySize;
    let texPos1 = floor(samplePos - 0.5) + 0.5;
    let f = samplePos - texPos1;

    let w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
    let w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
    let w2 = f * (0.5 + f * (2.0 - 1.5 * f));
    let w3 = f * f * (-0.5 + 0.5 * f);
    let w12 = w1 + w2;
    let offset12 = w2 / w12;

    let texPos0 = (texPos1 - 1.0) * C.displaySizeInv;
    let texPos3 = (texPos1 + 2.0) * C.displaySizeInv;
    let texPos12 = (texPos1 + offset12) * C.displaySizeInv;

    var result =
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos0.x, texPos12.y), 0.0) * (w0.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos12.x, texPos0.y), 0.0) * (w12.x * w0.y) +
        textureSampleLevel(historyIn, linearSampler, texPos12, 0.0) * (w12.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos3.x, texPos12.y), 0.0) * (w3.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos12.x, texPos3.y), 0.0) * (w12.x * w3.y);
    // Corner taps are dropped, so renormalize by the weight actually used.
    let wSum = w0.x * w12.y + w12.x * w0.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
    result = result / wSum;

    //* De-ring (issue #118)
    // The negative lobes overshoot next to a bright texel. Near 1 in tonemap
    // space (an HDR highlight lifted by pre-exposure) a few percent over hits
    // tonemapInvert's 0.999 cap and decodes to ~1000 / exposure. The variance
    // clip does not catch it: on a skewed 3x3 (a few bright taps) mean + sigma
    // lies above the brightest tap, so the box itself reaches past 1. Bound the
    // colour by the 2x2 texels the sample sits between (the Catmull-Rom
    // interpolation interval). The five bilinear taps would bound it for free,
    // but they are blurrier than the texels and cost 0.1\u20130.3 dB in motion plus
    // +1.3 % warp error (bench/docs/NEXT-STEPS.md \xA721); these four loads hit
    // the cache lines the taps just read. The age (.a) keeps its unclamped
    // resample: it is never tonemapped, and its exact reprojection is measured.
    let texel = vec2i(texPos1 - 0.5);
    let texelMax = vec2i(C.displaySize) - 1;
    let t00 = textureLoad(historyIn, clamp(texel, vec2i(0), texelMax), 0).rgb;
    let t10 = textureLoad(historyIn, clamp(texel + vec2i(1, 0), vec2i(0), texelMax), 0).rgb;
    let t01 = textureLoad(historyIn, clamp(texel + vec2i(0, 1), vec2i(0), texelMax), 0).rgb;
    let t11 = textureLoad(historyIn, clamp(texel + vec2i(1, 1), vec2i(0), texelMax), 0).rgb;
    let texelLo = min(min(t00, t10), min(t01, t11));
    let texelHi = max(max(t00, t10), max(t01, t11));
    return vec4f(clamp(result.rgb, texelLo, texelHi), max(result.a, 0.0));
}

// Clips a color toward the AABB center (Playdead's variance clipping) \u2014
// gentler than a hard clamp, no hue snapping at box corners.
// The epsilon sits on the extents too (Playdead's form): an axis with zero
// extent AND zero offset must not constrain the clip. Without it a perfectly
// achromatic 3\xD73 (Co/Cg variance exactly 0 \u2014 black backgrounds, empty canvas,
// greyscale content) gave t = 0/1e-6 = 0 on the chroma axes, snapping history
// to the box mean every frame however wide the luma box was: no accumulation
// at all there, just the current frame's 3\xD73 average (issue #51).
fn clipToAABB(center : vec3f, extents : vec3f, color : vec3f) -> vec3f {
    let dir = color - center;
    let scale = (extents + 1.0e-6) / max(abs(dir), vec3f(1.0e-6));
    let t = min(1.0, min(scale.x, min(scale.y, scale.z)));
    return center + dir * t;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    let renderCoord = clamp(vec2i(uv * C.renderSize), vec2i(0), vec2i(C.renderSize) - 1);
    var motion = textureLoad(dilatedMotion, renderCoord, 0).xy; { let ms = textureSampleLevel(dilatedMotion, linearSampler, uv, 0.0).xy; if (length((ms - motion) * C.renderSize) < 0.5) { motion = ms; } }
    let disocclusion = textureLoad(masks, renderCoord, 0).r;
    // Pre-exposure for this frame (auto or manual) \u2014 divided back out at output.
    // .b carries the app's host pre-exposure (1.0 when none is supplied).
    let frameInfo = textureLoad(exposureTex, vec2i(0), 0);
    let exposure = max(frameInfo.r, 1.0e-4);
    // Reactive mask: pixels the caller flags (particles, transparents) should
    // lean on the current frame instead of ghosting through history.
    var reactivity = 0.0;
    if (hasFlag(FLAG_REACTIVE)) {
        let rdim = vec2i(textureDimensions(reactiveMask));
        let rc = vec2i(floor(uv * C.renderSize - 0.5 - C.jitter)); for (var k = 0; k < 4; k++) { reactivity = max(reactivity, textureLoad(reactiveMask, clamp(rc + vec2i(k & 1, k >> 1), vec2i(0), rdim - 1), 0).r); }
    }

    //* Current Frame Upsample (jitter-aware Lanczos2)
    // srcPos is the display pixel in render texel-index space, shifted by
    // the jitter so distances are measured to where samples actually landed.
    let srcPos = uv * C.renderSize - 0.5 - C.jitter;
    let baseTexel = vec2i(round(srcPos));
    let maxCoord = vec2i(C.renderSize) - 1;

    var colorSum = vec3f(0.0);
    var alphaSum = 0.0;
    var weightSum = 0.0;
    var m1 = vec3f(0.0); // YCoCg first moment
    var m2 = vec3f(0.0); // YCoCg second moment
    var boxMin = vec3f(1.0e5);
    var boxMax = vec3f(-1.0e5);
    var alphaMin = 1.0e5;
    var alphaMax = -1.0e5;

    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            let coord = clamp(baseTexel + vec2i(x, y), vec2i(0), maxCoord);
            let d = srcPos - vec2f(coord);
            let w = exp(-mix(8.0, 2.5, reactivity) * dot(d, d));
            let src = textureLoad(inputColor, coord, 0);
            let c = tonemapInvertible(src.rgb * exposure);
            colorSum += c * w;
            // Alpha takes the same weights but none of the conditioning \u2014 it is
            // already bounded, and tonemapping a coverage value is meaningless.
            alphaSum += src.a * w;
            weightSum += w;

            let ycc = rgbToYCoCg(c);
            m1 += ycc;
            m2 += ycc * ycc;
            boxMin = min(boxMin, ycc);
            boxMax = max(boxMax, ycc);
            alphaMin = min(alphaMin, src.a);
            alphaMax = max(alphaMax, src.a);
        }
    }

    // Lanczos lobes go negative \u2014 dering by clamping into the local box.
    var current = yCoCgToRgb(clamp(
        rgbToYCoCg(colorSum / max(weightSum, 1.0e-4)),
        boxMin, boxMax,
    ));
    let currentAlpha = clamp(alphaSum / max(weightSum, 1.0e-4), alphaMin, alphaMax);

    // Confidence in the current sample: 1 when a jittered sample landed on
    // this display pixel, lower when we're interpolating between samples.
    let sampleDist = length(srcPos - vec2f(baseTexel));
    let confidence = clamp(1.0 - sampleDist, 0.25, 1.0);

    //* History Reprojection
    let prevUV = uv - motion;
    let offscreen = any(prevUV < vec2f(0.0)) || any(prevUV > vec2f(1.0));

    // Reset: the CPU flag, or the exposure pass's resolved reset (.a), which
    // folds in the app's GPU reset signal (a cut detector) without a readback.
    if (hasFlag(FLAG_RESET) || frameInfo.a > 0.5 || offscreen) {
        textureStore(historyOut, gid.xy, rn16(vec4f(current, 1.0 / C.maxAccumulation)));
        textureStore(locksOut, gid.xy, rn16(vec4f(0.0, 0.0, 0.0, currentAlpha)));
        return;
    }

    var history = sampleHistoryCatmullRom(prevUV);

    //* History Exposure Delta (FSR3's DeltaPreExposure)
    // If the app changed the pre-exposure baked into its render since last
    // frame, the reprojected history is in the old brightness domain and would
    // read as a full-screen shading change \u2014 ratio-correct it in linear space.
    // Without a preExposureTexture input both texels publish 1.0 and this is
    // skipped, leaving the pass bit-identical.
    // A fixed or app-supplied CONDITIONING exposure is corrected the same way
    // (issue #99): history was encoded under last frame's value (.r), and an
    // app can step it in one frame, which decoded as a 15\u2013160 % brightness pop
    // that took 50+ frames to fade. Auto-exposure is deliberately left
    // uncorrected: it tracks the scene's own brightness, so decoding old
    // history at the new exposure moves it toward the new lighting, and
    // correcting it measured 55 % more drift lag (bench/docs/NEXT-STEPS.md \xA723).
    let framePrev = textureLoad(exposurePrevTex, vec2i(0), 0);
    var historyRatio = 1.0;
    if (framePrev.b > 1.0e-4 && frameInfo.b > 1.0e-4) { historyRatio = frameInfo.b / framePrev.b; }
    if ((!hasFlag(FLAG_AUTO_EXPOSURE) || hasFlag(FLAG_EXTERNAL_EXPOSURE)) && framePrev.r > 1.0e-4) {
        historyRatio = historyRatio * (exposure / framePrev.r);
    }
    if (abs(historyRatio - 1.0) > 1.0e-3) {
        history = vec4f(tonemapInvertible(tonemapInvert(history.rgb) * historyRatio), history.a);
    }

    var sampleCount = history.a * C.maxAccumulation;

    //* Neighborhood Statistics (YCoCg)
    let mean = m1 / 9.0;
    let variance = max(m2 / 9.0 - mean * mean, vec3f(0.0));
    let curY = rgbToYCoCg(current).x;
    let contrast = boxMax.x - boxMin.x;

    //* Shading Change (from the signed-difference pyramid pass)
    // Half-render-resolution response in [0,1]; a zero dummy is bound when the
    // detector is disabled.
    var shadingChange = 0.0;
    if (hasFlag(FLAG_SHADING_CHANGE)) {
        let scDim = vec2i(textureDimensions(shadingChangeTex));
        let scCoord = clamp(renderCoord / 2, vec2i(0), scDim - 1);
        shadingChange = clamp(textureLoad(shadingChangeTex, scCoord, 0).r, 0.0, 1.0);
    }

    //* Luminance-Stability Lock
    // Detect a thin feature (a luminance outlier vs the neighborhood) that is
    // temporally stable, and grow a lock on it; the lock then shields the
    // feature from rectification below. Locks reproject through motion just
    // like the color history.
    //
    // The fetch is hoisted out of the branch because the alpha history shares
    // it (locks .a); with locks on \u2014 the default \u2014 that costs nothing new.
    let lockPrev = textureSampleLevel(locksIn, linearSampler, prevUV, 0.0);
    var lockLife = 0.0;
    var lockedLuma = curY;
    if (hasFlag(FLAG_LOCKS)) {
        // Thin feature = a luminance outlier vs its neighborhood with real
        // local contrast. Creation does NOT require frame-to-frame stability
        // (thin features alias under motion); instability is what breaks it.
        let peakiness = abs(curY - mean.x) / max(sqrt(variance.x), 1.0e-3);
        let featureStrength =
            smoothstep(LOCK_PEAK_LO, LOCK_PEAK_HI, peakiness) *
            smoothstep(LOCK_CONTRAST_LO, LOCK_CONTRAST_HI, contrast);

        lockedLuma = select(lockPrev.g, curY, lockPrev.r < 0.05);
        // Grow the lock while a feature is present, decay it otherwise.
        lockLife = lockPrev.r + select(-LOCK_DECAY, LOCK_GROW * featureStrength, featureStrength > 0.1);
        // Break on disocclusion or a shading change measured against the lock's
        // OWN tracked luma \u2014 not the neighborhood-mean detector, which on a thin
        // bright feature always disagrees with the (background-dominated) mean
        // and would break every lock. The mean-based detector only ages
        // non-locked history below.
        let lockShading = smoothstep(max(contrast, 1.0e-3), max(contrast, 1.0e-3) * 2.0, abs(curY - lockedLuma));
        lockLife = clamp(lockLife * (1.0 - disocclusion) * (1.0 - lockShading), 0.0, 1.0);
        // Reactive pixels (particles/transparents) are not stable thin features
        // to protect \u2014 don't let them form locks.
        lockLife = lockLife * (1.0 - reactivity);
    }

    //* History Rectification
    // Variance AABB of the current neighborhood in YCoCg; clip history into
    // it so shading changes cannot ghost. A lock widens the box so a protected
    // thin feature keeps its accumulated value instead of being pulled toward
    // the (darker/brighter) neighborhood mean.
    let motionTexels = length(motion * C.renderSize);
    let stillRelax = STILL_CLAMP_RELAX *
        (1.0 - smoothstep(STILL_MOTION_LO, STILL_MOTION_HI, motionTexels)) *
        clamp(sampleCount / C.maxAccumulation, 0.0, 1.0) *
        (1.0 - disocclusion) * (1.0 - shadingChange) * (1.0 - reactivity);
    let extents = sqrt(variance) * CLIP_GAMMA *
        (1.0 + lockLife * LOCK_CLAMP_RELAX + stillRelax);
    let historyYcc = rgbToYCoCg(history.rgb);
    let clippedYcc = clipToAABB(mean, extents, historyYcc);
    let rectifiedHistory = yCoCgToRgb(clippedYcc);

    // Disocclusion discards history outright. Deliberately NO aging by clip
    // magnitude (an earlier form aged by clipAmount): the neighborhood box is
    // built from the current jitter phase's taps, so at any contrasty edge the
    // CONVERGED history sits outside some phases' boxes and a clip-driven age
    // makes convergence unreachable \u2014 sample count saturates at a low
    // equilibrium and the still-scene output shimmers forever (consumer
    // report 3's rolling accumulation age). Stale shading is already handled
    // by the clip itself plus the shading-change detector's SHADING_AGE path;
    // this matches FSR2, which never ages history on rectification strength.
    sampleCount *= (1.0 - disocclusion);
    // A detected shading change ages history so the new shading converges fast;
    // a lock protects its thin feature from this (aliasing there is not a change).
    sampleCount *= (1.0 - SHADING_AGE * shadingChange * (1.0 - lockLife));
    // Reactive pixels keep almost no history so fast transparent motion doesn't
    // smear a trail behind it.
    sampleCount *= (1.0 - REACTIVE_STRENGTH * reactivity);

    //* Blend \u2014 locked features lean on the accumulated history so sub-pixel
    //* detail persists under motion instead of dimming.
    let near = max(exp(-8.0 * sampleDist * sampleDist), 0.02); let newCount = min(min(sampleCount, mix(C.maxAccumulation, 1.0, clamp(length(motion * C.displaySize) / 10.0, 0.0, 1.0)) * (1.0 - clamp(textureLoad(dilatedMotion, renderCoord, 0).w / 6.0, 0.0, 1.0))) + near, C.maxAccumulation);
    let baseAlpha = clamp(near / newCount, 0.25 / C.maxAccumulation, 1.0);
    var alpha = max(baseAlpha * (1.0 - LOCK_HISTORY_BOOST * lockLife), 1.0 / (C.maxAccumulation * 2.0));
    // Snap reactive pixels toward the current frame regardless of accumulation.
    alpha = mix(alpha, 1.0, REACTIVE_STRENGTH * reactivity);
    let result = mix(rectifiedHistory, current, alpha);

    //* Alpha Resolve
    // Alpha gets the color blend weight, so a coverage edge converges on the
    // same schedule as the color it belongs to. Its rectification is the local
    // 3x3 alpha range rather than a variance AABB: at a coverage edge the
    // jittered taps span the whole 0..1 range, so history passes untouched and
    // accumulates; on a flat region the range collapses and stale alpha cannot
    // ghost.
    // Still-scene relax, as for color: a feature thinner than a render texel
    // leaves some jitter phases with an all-0 (or all-1) 3x3, which would
    // re-snap the converged coverage every cycle. Where the color box is
    // widened because rectification has nothing legitimate to catch (still,
    // converged, no disocclusion / shading change / reactivity), the alpha
    // history passes unclamped; any of those signals restores the clamp.
    // The max() keeps this defined when the relax is tuned to 0 (stillRelax
    // is then 0 too, so the clamp stays hard); for any positive constant it
    // folds to the constant itself.
    let alphaRelax = stillRelax / max(STILL_CLAMP_RELAX, 1.0e-6);
    let rectifiedAlpha = mix(clamp(lockPrev.a, alphaMin, alphaMax), lockPrev.a, alphaRelax);
    let resultAlpha = clamp(mix(rectifiedAlpha, currentAlpha, alpha), 0.0, 1.0);

    textureStore(historyOut, gid.xy, rn16(vec4f(result, newCount * (1.0 - clamp(reactivity * 1.2, 0.0, 1.0)) / C.maxAccumulation)));
    // b = shading-change factor (for the debug view); a = resolved alpha.
    textureStore(locksOut, gid.xy, rn16(vec4f(lockLife, lockedLuma, shadingChange, resultAlpha)));
}
`),At=b(P,ce,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var linearSampler : sampler;
@group(0) @binding(3) var exposureTex : texture_2d<f32>;
@group(0) @binding(4) var outputColor : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var alphaSource : texture_2d<f32>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    var c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;

    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        c = tonemapInvert(c) / exposure;
    }

    let a = textureSampleLevel(alphaSource, linearSampler, uv, 0.0).a;
    textureStore(outputColor, gid.xy, vec4f(c, a));
}
`),It=b(P,N,`
@group(0) @binding(1) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(2) var masks : texture_2d<f32>;
@group(0) @binding(3) var dilatedDepth : texture_2d<f32>;
@group(0) @binding(4) var historyIn : texture_2d<f32>;
@group(0) @binding(5) var locksIn : texture_2d<f32>;
@group(0) @binding(6) var exposureTex : texture_2d<f32>;
@group(0) @binding(7) var inputColor : texture_2d<f32>;
@group(0) @binding(8) var reactiveMask : texture_2d<f32>;
@group(0) @binding(9) var outputColor : texture_storage_2d<rgba16float, write>;

// Simple HSV-ish direction coloring for motion vectors.
fn motionToColor(m : vec2f) -> vec3f {
    // sqrt response so slow sub-pixel motion is still visible without the
    // fast-motion end saturating instantly (linear scaling reads as "black").
    let mag = clamp(sqrt(length(m) * 8.0), 0.0, 1.0);
    let dir = normalize(select(m, vec2f(1.0, 0.0), length(m) < 1.0e-6));
    return vec3f(0.5 + 0.5 * dir.x * mag, 0.5 + 0.5 * dir.y * mag, mag);
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    let renderCoord = clamp(vec2i(uv * C.renderSize), vec2i(0), vec2i(C.renderSize) - 1);

    var c = vec3f(0.0);
    switch (C.debugMode) {
        case 1u: { // Motion vectors
            c = motionToColor(textureLoad(dilatedMotion, renderCoord, 0).xy);
        }
        case 2u: { // Disocclusion mask
            c = vec3f(textureLoad(masks, renderCoord, 0).r);
        }
        case 3u: { // Linear depth, log-scaled into visible range
            let d = textureLoad(dilatedDepth, renderCoord, 0).r;
            c = vec3f(clamp(log2(1.0 + d) / 8.0, 0.0, 1.0));
        }
        case 4u: { // Accumulation age
            c = vec3f(textureLoad(historyIn, vec2i(gid.xy), 0).a);
        }
        case 5u: { // Luminance-stability locks (r = lifetime)
            c = vec3f(textureLoad(locksIn, vec2i(gid.xy), 0).r);
        }
        case 6u: { // Auto-exposed scene luminance \u2014 should read near mid-grey
            let exposure = textureLoad(exposureTex, vec2i(0), 0).r;
            let l = luma(textureLoad(inputColor, renderCoord, 0).rgb) * exposure;
            c = vec3f(clamp(l, 0.0, 1.0));
        }
        case 7u: { // Shading-change factor (packed into locks.b by accumulate)
            c = vec3f(textureLoad(locksIn, vec2i(gid.xy), 0).b);
        }
        case 8u: { // Reactive mask
            let rdim = vec2i(textureDimensions(reactiveMask));
            c = vec3f(textureLoad(reactiveMask, clamp(renderCoord, vec2i(0), rdim - 1), 0).r);
        }
        default: {}
    }

    textureStore(outputColor, gid.xy, vec4f(c, 1.0));
}
`),Ot=b(P,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var outputColor : texture_storage_2d<rgba16float, write>;

// Loads a render-resolution texel in the caller's color domain, alpha included.
fn easuLoad(p : vec2i) -> vec4f {
    let clamped = clamp(p, vec2i(0), vec2i(C.renderSize) - 1);
    return textureLoad(inputColor, clamped, 0);
}

// EASU operates on a green-weighted luma: L = 0.5*R + G + 0.5*B.
fn easuLuma(c : vec4f) -> f32 {
    return 0.5 * c.r + c.g + 0.5 * c.b;
}

// Gradient analysis for one of the 4 nearest texels ('c' center of a +
// pattern: a above, b left, d right, e below). Accumulates the bilinearly
// weighted edge direction and edge strength (FsrEasuSetF).
fn easuSet(
    dir : ptr<function, vec2f>, len : ptr<function, f32>,
    w : f32,
    lA : f32, lB : f32, lC : f32, lD : f32, lE : f32,
) {
    //* Horizontal Gradient
    let dc = lD - lC;
    let cb = lC - lB;
    var lenX = max(abs(dc), abs(cb));
    lenX = 1.0 / max(lenX, 1.0e-5);
    let dirX = lD - lB;
    (*dir).x += dirX * w;
    lenX = clamp(abs(dirX) * lenX, 0.0, 1.0);
    lenX *= lenX;
    *len += lenX * w;

    //* Vertical Gradient
    let ec = lE - lC;
    let ca = lC - lA;
    var lenY = max(abs(ec), abs(ca));
    lenY = 1.0 / max(lenY, 1.0e-5);
    let dirY = lE - lA;
    (*dir).y += dirY * w;
    lenY = clamp(abs(dirY) * lenY, 0.0, 1.0);
    lenY *= lenY;
    *len += lenY * w;
}

// One kernel tap: rotate the offset into edge space, apply anisotropy, then
// evaluate the polynomial Lanczos2 approximation (FsrEasuTapF).
fn easuTap(
    aC : ptr<function, vec4f>, aW : ptr<function, f32>,
    off : vec2f, dir : vec2f, len : vec2f, lob : f32, clp : f32, c : vec4f,
) {
    var v = vec2f(
        off.x * dir.x + off.y * dir.y,
        off.x * (-dir.y) + off.y * dir.x,
    );
    v *= len;
    var d2 = dot(v, v);
    d2 = min(d2, clp);
    // (25/16 * (2/5 x\xB2 - 1)\xB2 - 9/16) * (lob x\xB2 - 1)\xB2  \u2014 base * window
    var wB = (2.0 / 5.0) * d2 - 1.0;
    var wA = lob * d2 - 1.0;
    wB *= wB;
    wA *= wA;
    wB = (25.0 / 16.0) * wB - (25.0 / 16.0 - 1.0);
    let w = wB * wA;
    *aC += c * w;
    *aW += w;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    //* Source Position
    // Map the output pixel into render-texture space and split into the
    // integer base + sub-texel offset used for kernel/gradient weights.
    var pp = (vec2f(gid.xy) + 0.5) * C.renderSize * C.displaySizeInv - 0.5;
    let fp = floor(pp);
    pp -= fp;
    let ip = vec2i(fp);

    //* 12-Tap Footprint
    //    b c
    //  e f g h
    //  i j k l
    //    n o
    let cB = easuLoad(ip + vec2i(0, -1));
    let cC = easuLoad(ip + vec2i(1, -1));
    let cE = easuLoad(ip + vec2i(-1, 0));
    let cF = easuLoad(ip + vec2i(0, 0));
    let cG = easuLoad(ip + vec2i(1, 0));
    let cH = easuLoad(ip + vec2i(2, 0));
    let cI = easuLoad(ip + vec2i(-1, 1));
    let cJ = easuLoad(ip + vec2i(0, 1));
    let cK = easuLoad(ip + vec2i(1, 1));
    let cL = easuLoad(ip + vec2i(2, 1));
    let cN = easuLoad(ip + vec2i(0, 2));
    let cO = easuLoad(ip + vec2i(1, 2));

    let lB = easuLuma(cB); let lC = easuLuma(cC);
    let lE = easuLuma(cE); let lF = easuLuma(cF);
    let lG = easuLuma(cG); let lH = easuLuma(cH);
    let lI = easuLuma(cI); let lJ = easuLuma(cJ);
    let lK = easuLuma(cK); let lL = easuLuma(cL);
    let lN = easuLuma(cN); let lO = easuLuma(cO);

    //* Edge Analysis
    // Bilinear blend of the gradient analysis at the 4 nearest texels
    // (f, g, j, k), weighted by the sub-texel position.
    var dir = vec2f(0.0);
    var len = 0.0;
    easuSet(&dir, &len, (1.0 - pp.x) * (1.0 - pp.y), lB, lE, lF, lG, lJ);
    easuSet(&dir, &len, pp.x * (1.0 - pp.y), lC, lF, lG, lH, lK);
    easuSet(&dir, &len, (1.0 - pp.x) * pp.y, lF, lI, lJ, lK, lN);
    easuSet(&dir, &len, pp.x * pp.y, lG, lJ, lK, lL, lO);

    //* Kernel Shaping
    // Normalize the direction; degenerate (flat) regions fall back to axis
    // aligned with zero edge strength.
    let dir2 = dir * dir;
    var dirR = dir2.x + dir2.y;
    let zro = dirR < (1.0 / 32768.0);
    dirR = inverseSqrt(max(dirR, 1.0e-12));
    dirR = select(dirR, 1.0, zro);
    dir.x = select(dir.x, 1.0, zro);
    dir *= dirR;
    // Edge strength from {0..2} to {0..1}, shaped with a square.
    len = len * 0.5;
    len *= len;
    // Stretch the kernel along the edge: 1.0 axis-aligned up to sqrt(2)
    // on diagonals, and contract it across the edge.
    let stretch = (dir.x * dir.x + dir.y * dir.y) / max(abs(dir.x), abs(dir.y));
    let len2 = vec2f(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
    // Negative lobe strength and window clipping point.
    let lob = 0.5 + ((1.0 / 4.0 - 0.04) - 0.5) * len;
    let clp = 1.0 / lob;

    //* Accumulation
    // Dering clamp uses the 4 nearest texels only.
    let min4 = min(min(cF, cG), min(cJ, cK));
    let max4 = max(max(cF, cG), max(cJ, cK));
    var aC = vec4f(0.0);
    var aW = 0.0;
    easuTap(&aC, &aW, vec2f(0.0, -1.0) - pp, dir, len2, lob, clp, cB);
    easuTap(&aC, &aW, vec2f(1.0, -1.0) - pp, dir, len2, lob, clp, cC);
    easuTap(&aC, &aW, vec2f(-1.0, 0.0) - pp, dir, len2, lob, clp, cE);
    easuTap(&aC, &aW, vec2f(0.0, 0.0) - pp, dir, len2, lob, clp, cF);
    easuTap(&aC, &aW, vec2f(1.0, 0.0) - pp, dir, len2, lob, clp, cG);
    easuTap(&aC, &aW, vec2f(2.0, 0.0) - pp, dir, len2, lob, clp, cH);
    easuTap(&aC, &aW, vec2f(-1.0, 1.0) - pp, dir, len2, lob, clp, cI);
    easuTap(&aC, &aW, vec2f(0.0, 1.0) - pp, dir, len2, lob, clp, cJ);
    easuTap(&aC, &aW, vec2f(1.0, 1.0) - pp, dir, len2, lob, clp, cK);
    easuTap(&aC, &aW, vec2f(2.0, 1.0) - pp, dir, len2, lob, clp, cL);
    easuTap(&aC, &aW, vec2f(0.0, 2.0) - pp, dir, len2, lob, clp, cN);
    easuTap(&aC, &aW, vec2f(1.0, 2.0) - pp, dir, len2, lob, clp, cO);

    let pix = min(max4, max(min4, aC / aW));
    textureStore(outputColor, gid.xy, pix);
}
`),Dt=b(P,`
@group(0) @binding(1) var opaqueColor : texture_2d<f32>;
@group(0) @binding(2) var finalColor : texture_2d<f32>;
@group(0) @binding(3) var reactiveOut : texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(4) var incomingReactive : texture_2d<f32>;

// Below this per-channel difference the pixel is treated as unchanged (opaque);
// above it, scaled up to a cap so a faint transparent still reacts meaningfully.
const REACTIVE_THRESHOLD : f32 = 0.04;
const REACTIVE_SCALE : f32 = 2.0;
const REACTIVE_MAX : f32 = 0.9;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let p = vec2i(gid.xy);
    let o = textureLoad(opaqueColor, p, 0).rgb;
    let f = textureLoad(finalColor, p, 0).rgb;
    let d = abs(f - o);
    let diff = max(d.r, max(d.g, d.b));
    let generated = clamp((diff - REACTIVE_THRESHOLD) * REACTIVE_SCALE, 0.0, REACTIVE_MAX);
    // Merge, don't overwrite: the strongest reactivity claim wins. The dummy
    // is 1\xD71 \u2014 clamp the load so any render-res incoming mask reads per-texel
    // while the dummy reads its lone zero everywhere.
    let incomingSize = vec2i(textureDimensions(incomingReactive));
    let incoming = textureLoad(incomingReactive, min(p, incomingSize - 1), 0).r;
    let reactive = max(generated, clamp(incoming, 0.0, 1.0));
    textureStore(reactiveOut, p, vec4f(reactive, 0.0, 0.0, 1.0));
}
`);function Q(i,e=!1){return b(P,ce,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var exposureTex : texture_2d<f32>;
@group(0) @binding(3) var outputColor : texture_storage_2d<rgba16float, write>;
@group(0) @binding(4) var alphaSource : texture_2d<f32>;

// Maximum sharpening lobe magnitude \u2014 set so a single tap cannot exceed the
// local contrast ring (0.25 - 1/16 in the reference).
const RCAS_LIMIT : f32 = 0.25 - (1.0 / 16.0);
${e?`
// Loads a display-resolution texel as-is: conditioned tonemap-space history on
// the temporal path, the caller's linear domain on the spatial path (main
// conditions those taps itself).
fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    return textureLoad(inputColor, clamped, 0).rgb;
}`:`
// Loads a display-resolution texel in the caller's linear/HDR domain.
fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    let sp = vec2i(gid.xy);

    //* Cross Neighborhood
    //   b
    // d e f
    //   h
${e?`    let bIn = rcasLoad(sp + vec2i(0, -1));
    let dIn = rcasLoad(sp + vec2i(-1, 0));
    let eIn = rcasLoad(sp);
    let fIn = rcasLoad(sp + vec2i(1, 0));
    let hIn = rcasLoad(sp + vec2i(0, 1));
    // The limiter below assumes [0,1]. Accumulate history already arrives
    // conditioned; the spatial path's linear/HDR taps get the same invertible
    // tonemap here, so both paths sharpen in one bounded space. A uniform
    // branch, not select(), so the temporal path pays nothing for it.
    var b = bIn;
    var d = dIn;
    var e = eIn;
    var f = fIn;
    var h = hIn;
    if (!hasFlag(FLAG_INPUT_REINHARD)) {
        b = tonemapInvertible(bIn);
        d = tonemapInvertible(dIn);
        e = tonemapInvertible(eIn);
        f = tonemapInvertible(fIn);
        h = tonemapInvertible(hIn);
    }`:`    let b = rcasLoad(sp + vec2i(0, -1));
    let d = rcasLoad(sp + vec2i(-1, 0));
    let e = rcasLoad(sp);
    let f = rcasLoad(sp + vec2i(1, 0));
    let h = rcasLoad(sp + vec2i(0, 1));`}
${i?`
    // FSR's inexpensive luma is scaled by two; the scale cancels in ratios.
    let bL = 0.5 * b.r + b.g + 0.5 * b.b;
    let dL = 0.5 * d.r + d.g + 0.5 * d.b;
    let eL = 0.5 * e.r + e.g + 0.5 * e.b;
    let fL = 0.5 * f.r + f.g + 0.5 * f.b;
    let hL = 0.5 * h.r + h.g + 0.5 * h.b;
`:""}

    //* Sharpening Lobe
    // Min/max ring per channel bounds how strong the negative lobe may be
    // before the output would exceed local contrast.
    let mn4 = min(min(b, d), min(f, h));
    let mx4 = max(max(b, d), max(f, h));
${i?`
    let lowerLimiterMultiplier = clamp(
        eL / min(min(bL, dL), min(fL, hL)),
        0.0,
        1.0
    );
`:""}
    let hitMin = mn4 / (4.0 * mx4)${i?" * lowerLimiterMultiplier":""};
    let hitMax = (vec3f(1.0) - mx4) / (4.0 * mn4 - 4.0);
    let lobeRGB = max(-hitMin, hitMax);
    // C.sharpness 1 -> 0 attenuation stops (sharpest), 0 -> 2 stops.
    let peak = exp2(-2.0 * (1.0 - C.sharpness));
    var lobe = max(-RCAS_LIMIT, min(max(lobeRGB.r, max(lobeRGB.g, lobeRGB.b)), 0.0)) * peak;

    //* Denoise (FSR1's FSR_RCAS_DENOISE)
    // A lone luma outlier vs its cross-neighborhood, normalized by the local
    // range, reads as noise; attenuate the lobe there (up to 50%) so RCAS
    // doesn't amplify grain from noisy inputs (e.g. reduced-res SSR/GI).
    if (hasFlag(FLAG_RCAS_DENOISE)) {
${i?`
        let mn = min(min(min(bL, dL), eL), min(fL, hL));
        let mx = max(max(max(bL, dL), eL), max(fL, hL));
        var nz = 0.25 * (bL + dL + fL + hL) - eL;
        nz = clamp(abs(nz) / max(mx - mn, 1.0e-4), 0.0, 1.0);
        lobe *= 1.0 - 0.5 * nz;
`:`
        let mn = min(min(b.g, d.g), min(f.g, h.g));
        let mx = max(max(b.g, d.g), max(f.g, h.g));
        var nz = 0.25 * (b.g + d.g + f.g + h.g) - e.g;
        nz = clamp(abs(nz) / max(mx - mn, 1.0e-4), 0.0, 1.0);
        lobe *= 1.0 - 0.5 * nz;
`}
    }

    //* Resolve
    let rcpL = 1.0 / (4.0 * lobe + 1.0);
${e?`
    var pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;
    // Both paths cap the inverted result at the same lobe applied in linear
    // space against the darkest ring tap:
    //   center + 4 * |lobe| * rcpL * (center - ring min).
    // The limiter keeps the result inside the conditioned range, but that
    // range ends at linear infinity: near 1 a conditioned step of 0.008
    // doubles the value. Uncapped, an isolated peak became a ~1000x firefly
    // (issue #32) and a converged 64 plateau corner read 127 at sharpness 1,
    // against 64-67 for linear RCAS (issue #50). With a non-negative ring min
    // the cap is at most center / (1 - 4 * RCAS_LIMIT * peak), linear RCAS's
    // own maximum gain, so it is never looser than the #32 gain cap it
    // replaces. A uniform ring makes it exactly linear RCAS's result for the
    // same lobe, and any brighter ring tap loosens it, so it binds on HDR
    // edges and isolated peaks and leaves ordinary edges bit-exact.
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the accumulate conditioning once on the sharpened result: invert
        // the tonemap, then divide out the baked-in pre-exposure. The ring
        // minimum is inverted once: the inversion is monotone, so the
        // per-channel min of the conditioned taps is at or below every
        // inverted ring tap.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        let eLin = tonemapInvert(e);
        let mnLin = tonemapInvert(max(mn4, vec3f(0.0)));
        let ceiling = eLin - 4.0 * lobe * rcpL * max(eLin - mnLin, vec3f(0.0));
        pix = min(tonemapInvert(max(pix, vec3f(0.0))) / exposure, ceiling / exposure);
    } else {
        // Spatial: invert the tap conditioning once, anchored on the exact
        // linear center: an unsharpened pixel passes through bit-exact, and
        // values beyond tonemapInvert's clamp (linear ~1000) are not flattened
        // to it. This input has no pre-exposure bounding it, so isolated peaks
        // overshoot the conditioned range easily (a lone 0.5 on near-black
        // became 1303 at sharpness 1 in GPU probes). The linear taps are at
        // hand, so the cap needs no inversion.
        let mnIn = max(min(min(bIn, dIn), min(fIn, hIn)), vec3f(0.0));
        let ceiling = max(eIn, vec3f(0.0)) - 4.0 * lobe * rcpL * max(eIn - mnIn, vec3f(0.0));
        pix = clamp(
            eIn + tonemapInvert(max(pix, vec3f(0.0))) - tonemapInvert(e),
            vec3f(0.0),
            ceiling
        );
    }`:`
    let pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;`}

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));
}
`)}function je(i){let e=Q(!0);return i==="hoisted"?e.replace(`fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`,`fn rcasLoad(p : vec2i, rcpExposure : f32) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        return tonemapInvert(c) * rcpExposure;
    }
    return c;
}`).replace("    let sp = vec2i(gid.xy);",`    let sp = vec2i(gid.xy);
    // Undo the pre-exposure the accumulate pass baked in \u2014 once, not per tap.
    var rcpExposure = 1.0;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        rcpExposure = 1.0 / max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
    }`).replace(/rcasLoad\(sp( \+ vec2i\(-?\d, -?\d\))?\)/g,t=>t.replace(/\)$/,", rcpExposure)")):e.replace(`fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`,`fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    return textureLoad(inputColor, clamped, 0).rgb;
}`).replace(`    let pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));`,`    var pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the conditioning once on the sharpened result instead of per tap.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        pix = tonemapInvert(max(pix, vec3f(0.0))) / exposure;
    }

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));`)}Q(!1);Q(!0);var Gt=Q(!0,!0);je("hoisted");je("tonemap-space");var $e=`
@group(0) @binding(1) var sceneDepth : texture_depth_2d;
@group(0) @binding(2) var sceneVelocity : texture_2d<f32>;
@group(0) @binding(3) var dilatedDepth : texture_storage_2d<r32float, write>;
@group(0) @binding(4) var dilatedMotion : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var<storage, read_write> reconstructedDepth : array<atomic<u32>>;

// Bilinear taps lighter than this neither scatter nor vote (matches the
// reference; the depth clip uses the same floor so the footprints agree).
const DEPTH_TAP_WEIGHT_FLOOR : f32 = 6.1e-4;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let center = vec2i(gid.xy);
    let maxCoord = vec2i(C.renderSize) - 1;

    //* Nearest Depth Search (dilate)
    // With a reversed depth buffer larger values are nearer; otherwise smaller.
    let reversed = hasFlag(FLAG_REVERSED_DEPTH);
    var bestDepth = textureLoad(sceneDepth, center, 0); let centerDepth = bestDepth;
    var farthestDepth = bestDepth;
    var bestCoord = center;
    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            if (x == 0 && y == 0) { continue; }
            let p = clamp(center + vec2i(x, y), vec2i(0), maxCoord);
            let d = textureLoad(sceneDepth, p, 0);
            // Parenthesize the comparisons: WGSL otherwise parses the
            // '<' ... '>' as a template argument list and fails to compile.
            let nearer = select((d < bestDepth), (d > bestDepth), reversed);
            if (nearer) {
                bestDepth = d;
                bestCoord = p;
            }
            let farther = select((d > farthestDepth), (d < farthestDepth), reversed);
            if (farther) { farthestDepth = d; }
        }
    }

    let curDepth = linearizeDepth(bestDepth);
    // The neighborhood's own depth relief in view units \u2014 how much the local
    // surface slopes across one texel ring. Neighbors on a slope scatter into
    // overlapping footprints, so a tap can legitimately read a depth up to
    // this much nearer without being a different surface.
    let localRelief = max(linearizeDepth(farthestDepth) - curDepth, 0.0);
    let uvDelta = textureLoad(sceneVelocity, select(bestCoord, center, curDepth > linearizeDepth(centerDepth) * 0.94), 0).xy * C.motionScale;
    textureStore(dilatedDepth, gid.xy, vec4f(curDepth, 0.0, 0.0, 0.0));
    textureStore(dilatedMotion, gid.xy, vec4f(uvDelta, localRelief, max(textureLoad(sceneVelocity, center, 0).z, textureLoad(sceneVelocity, bestCoord, 0).z) * length((textureLoad(sceneVelocity, center, 0).xy * C.motionScale - uvDelta) * C.displaySize)));

    //* Scatter \u2014 reconstructed previous depth
    // Motion-only previous position: the depth clip gathers the same
    // footprint, so any common offset (the jitter delta) cancels.
    let prevUV = (vec2f(gid.xy) + 0.5) * C.renderSizeInv - uvDelta;
    let samplePosition = prevUV * C.renderSize - 0.5;
    let base = vec2i(floor(samplePosition));
    let fraction = fract(samplePosition);
    let weights = vec4f(
        (1.0 - fraction.x) * (1.0 - fraction.y),
        fraction.x * (1.0 - fraction.y),
        (1.0 - fraction.x) * fraction.y,
        fraction.x * fraction.y
    );
    let offsets = array<vec2i, 4>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1), vec2i(1, 1));
    let encoded = bitcast<u32>(max(curDepth, 0.0));
    let width = i32(C.renderSize.x);
    for (var index = 0; index < 4; index++) {
        if (weights[index] <= DEPTH_TAP_WEIGHT_FLOOR) { continue; }
        let p = base + offsets[index];
        if (any(p < vec2i(0)) || any(p > maxCoord)) { continue; }
        atomicMin(&reconstructedDepth[u32(p.y * width + p.x)], encoded);
    }
}
`,Nt=b(P,gt,$e);function z(i,e,t,r=1){let s=i.split(e).length-1;if(s!==r)throw new Error(`@pmndrs/upscaler: linear-depth reconstruct expected ${r} \xD7 ${JSON.stringify(e)}, found ${s}.`);return i.split(e).join(t)}var Ut=`
fn loadViewDepth(p : vec2i) -> f32 {
    let bits = bitcast<u32>(textureLoad(sceneDepth, p, 0).r) & 0x7fffffffu;
    return select(C.depthNearFar.y, bitcast<f32>(bits), (bits != 0u) && (bits < 0x7f800000u));
}
`;function Bt(){let i=z($e,"@group(0) @binding(1) var sceneDepth : texture_depth_2d;","@group(0) @binding(1) var sceneDepth : texture_2d<f32>;");return i=z(i,"textureLoad(sceneDepth, center, 0)","loadViewDepth(center)"),i=z(i,"textureLoad(sceneDepth, p, 0)","loadViewDepth(p)"),i=z(i,`    // With a reversed depth buffer larger values are nearer; otherwise smaller.
    let reversed = hasFlag(FLAG_REVERSED_DEPTH);`,`    // Linear view distance: smaller is always nearer (FLAG_REVERSED_DEPTH
    // describes hardware depth and is ignored here).
    let reversed = false;`),i=z(i,"linearizeDepth(bestDepth)","bestDepth"),i=z(i,"linearizeDepth(farthestDepth)","farthestDepth"),i}var zt=b(P,Ut,Bt()),Ft=b(P,`
@group(0) @binding(1) var dilatedDepth : texture_2d<f32>;
@group(0) @binding(2) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(3) var<storage, read> reconstructedDepth : array<u32>;
@group(0) @binding(4) var maskOutput : texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(5) var<storage, read_write> nextReconstructedDepth : array<u32>;
@group(0) @binding(6) var resetSignal : texture_2d<f32>;

// AMD's separation tolerance (ffx_fsr2_depth_clip.h): the minimum view-depth
// gap that reads as a different surface scales with viewport resolution and
// scene depth, absorbing depth-buffer quantization without a scene-tuned guess.
const DEPTH_SEPARATION_CONSTANT : f32 = 1.37e-5;
const DEPTH_TAP_WEIGHT_FLOOR : f32 = 6.1e-4;
// +inf bits: an empty slot reads as farther than any surface.
const EMPTY_DEPTH : u32 = 0x7f800000u;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let center = vec2i(gid.xy);
    let maxCoord = vec2i(C.renderSize) - 1;
    let width = i32(C.renderSize.x);
    // Ping-pong clear: one texel per slot, so every slot of the buffer the
    // next frame scatters into is emptied without a clear dispatch.
    nextReconstructedDepth[u32(center.y * width + center.x)] = EMPTY_DEPTH;
    // Reset: no history survives this frame, so none of it is the same surface.
    // Applied at the store rather than as an early return, so the signal's
    // fetch overlaps the pass's own loads instead of gating them.
    let reset = hasFlag(FLAG_RESET) || textureLoad(resetSignal, vec2i(0), 0).r > 0.5;

    let curDepth = textureLoad(dilatedDepth, center, 0).r;
    let motion = textureLoad(dilatedMotion, center, 0);
    let uvDelta = motion.xy;
    let localRelief = motion.z;

    let uv = (vec2f(gid.xy) + 0.5) * C.renderSizeInv;
    let prevUV = uv - uvDelta;
    if (any(prevUV < vec2f(0.0)) || any(prevUV > vec2f(1.0))) {
        textureStore(maskOutput, gid.xy, vec4f(1.0, 0.0, 0.0, 1.0));
        return;
    }
    let samplePosition = prevUV * C.renderSize - 0.5;
    let base = vec2i(floor(samplePosition));
    let fraction = fract(samplePosition);
    let offsets = array<vec2i, 4>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1), vec2i(1, 1));
    let weights = vec4f(
        (1.0 - fraction.x) * (1.0 - fraction.y),
        fraction.x * (1.0 - fraction.y),
        (1.0 - fraction.x) * fraction.y,
        fraction.x * fraction.y
    );
    let halfViewportWidth = length(C.renderSize * 0.5);
    var surfaceConfidence = 0.0;
    var sawValidTap = false;
    for (var index = 0; index < 4; index++) {
        let weight = weights[index];
        if (weight <= DEPTH_TAP_WEIGHT_FLOOR) { continue; }
        let p = clamp(base + offsets[index], vec2i(0), maxCoord);
        // This pixel scattered into its own footprint, so a tap reads its own
        // depth unless something nearer reprojects there too (empty slots
        // only occur at the clamped border and read as +inf).
        let tapDepth = bitcast<f32>(reconstructedDepth[u32(p.y * width + p.x)]);
        let difference = curDepth - tapDepth;
        // A tap at or behind the current surface: nothing in front \u2014 full
        // confidence. Taps in front witness an occluder that moved off this
        // point, with confidence falling as the separation exceeds tolerance.
        var tapConfidence = 1.0;
        if (difference > 0.0) {
            // Tolerance: the viewport/depth-scaled quantization term
            // (reference formulation), widened by the neighborhood's own
            // relief so a slope's per-texel depth change is not separation.
            let required = max(
                DEPTH_SEPARATION_CONSTANT * halfViewportWidth * max(curDepth, tapDepth),
                localRelief,
            );
            tapConfidence = clamp(required / max(difference, 1.0e-7), 0.0, 1.0);
        }
        // MAX vote, not a weighted mean: if ANY footprint tap recognizes the
        // current surface it is the same surface; a genuine disocclusion has
        // every tap covered by the occluder that moved away.
        surfaceConfidence = max(surfaceConfidence, tapConfidence);
        sawValidTap = true;
    }
    let disocclusion = select(0.0, clamp(1.0 - surfaceConfidence, 0.0, 1.0), sawValidTap);
    textureStore(maskOutput, gid.xy, vec4f(select(disocclusion, 1.0, reset), 0.0, 0.0, 1.0));
}
`),jt=b(P,N,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var lumaHistoryIn : texture_2d<f32>;
@group(0) @binding(3) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(4) var exposureTex : texture_2d<f32>;
@group(0) @binding(5) var exposurePrevTex : texture_2d<f32>;
@group(0) @binding(6) var lumaHistoryOut : texture_storage_2d<r32float, write>;
@group(0) @binding(7) var shadingChangeOut : texture_storage_2d<r32float, write>;
@group(0) @binding(8) var masks : texture_2d<f32>;
@group(0) @binding(9) var blockMemoryIn : texture_2d<u32>;
@group(0) @binding(10) var blockMemoryOut : texture_storage_2d<rgba32uint, write>;

// Per-thread block state: x = current-luma sum, y = reprojected previous-luma
// sum, z = current-luma\xB2 sum, w = previous-luma\xB2 sum (each frame's own
// within-block spread, for the block's coefficient of variation).
// Luma is averaged BEFORE taking any ratio: per-texel relative differences are
// asymmetric (the darker side of any jitter/alias residue always yields the
// larger ratio), so their signed mean carries a coherent bias on
// high-frequency content \u2014 measured as a 0.07\u20130.10 still-scene floor.
var<workgroup> tileSums : array<vec4f, 64>;
// 1 where any texel of the thread's 2\xD72 moved, was disoccluded or reset: the
// block's memory describes other content and restarts.
var<workgroup> tileMoving : array<f32, 64>;
// This frame's reset: the CPU flag or the exposure pass's resolved reset (.a,
// which folds in the app's GPU reset signal), or this pass's own priming.
// Set once at the top of main.
var<private> frameReset : bool;

// The detector's first frame after turning on mid-history (a late compile or
// a runtime toggle \u2014 UpscalerCore never restarts history for either): its
// luma history and block memory are stale, so it runs as on a reset \u2014 every
// texel compares neutrally (response 0) and every block restarts its memory
// from the current mean \u2014 while the rest of the frame keeps its history.
// Local to this pass (like moments.ts's bit): WGSL_CONSTANTS stays unchanged.
const FLAG_SHADING_PRIME : u32 = 4096u;

// Per-scale base noise floors for the relative difference of block means.
// Only the 4\xD74 and 8\xD78 scales contribute to the response \u2014 this is the
// "coarse mip" of the roadmap item: 2\xD72 means of a thin feature still swing
// under sub-pixel jitter no matter the floor (measured as per-block speckle on
// grid intersections and silhouettes), while a genuinely changing small
// feature still moves its containing 4\xD74 mean.
const SHADING_FLOOR_MID : f32 = 0.08;    // 4\xD74 render-texel means
const SHADING_FLOOR_COARSE : f32 = 0.04; // 8\xD78
// Adaptive part: jitter/alias flicker of a block mean scales with the block's
// own luma contrast, so the floor grows with its coefficient of variation.
// Flat regions (cv \u2248 0) stay maximally sensitive; a checkerboard block
// (cv \u2248 1) is inherently ambiguous and defers to the variance-clip path. A
// block whose luma sits in a few texels over black (sub-texel wires, issue
// #22) reads cv \u2248 \u221A(N/m \u2212 1) for m lit texels of N \u2014 its whole mean can come
// and go with the jitter phase, and this term keeps it from firing.
const SHADING_FLOOR_CV : f32 = 0.35;

//* Block memory (NEXT-STEPS \xA714, measured on Q18).
// 8 means: 4 left a quarter of the Q18 false positives (0.52 % of the frame vs
// 0.12 %), because 4 consecutive jitter phases rarely span a block's full
// alias swing.
const SHADING_MEMORY_SLOTS : u32 = 8u;
// The range is trusted only when this frame's jump from the previous mean is
// at most this \xD7 the largest jump between stored means. Alias flicker repeats
// jumps of its own size; a ramp's are small, so a step right after one (Q9
// f180) is not hidden inside the ramp's range (without the gate it lost two
// thirds of its response). At 1.0 a sixth of the false positives come back on
// Q18 (0.75 % vs 0.12 %) \u2014 the newest of 8 jumps is the largest one time in 8.
const SHADING_MEMORY_JUMP_GAIN : f32 = 1.5;
// Render-px motion above which a block's stored means describe other content.
const SHADING_MEMORY_STILL_PX : f32 = 0.05;

// Sums this texel's current luma, the previous frame's luma reprojected to the
// same world position (jitter-delta compensated; the compared value is clamped
// into the bilinear footprint's tap range \u2014 see below), and both squared.
// Reset/offscreen texels contribute neutrally
// (prev = cur), and disoccluded texels are neutralized toward it \u2014 their
// previous luma belongs to another surface, and disocclusion already discards
// that history downstream.
fn lumaPair(
    coord : vec2i,
    currentLuma : f32,
    hostRatio : f32,
    conditioning : f32,
    motion : vec2f,
    disocclusion : f32,
) -> vec4f {
    let currentSq = currentLuma * currentLuma;
    let neutral = vec4f(currentLuma, currentLuma, currentSq, currentSq);
    if (frameReset) { return neutral; }
    let uv = (vec2f(coord) + 0.5) * C.renderSizeInv;
    // Off-screen tested on the motion-only reprojection, as in reconstruct.ts:
    // the jitter shift alone must not push border texels out of detection.
    let motionUv = uv - motion;
    if (any(motionUv < vec2f(0.0)) || any(motionUv > vec2f(1.0))) {
        return neutral;
    }
    // Texel i samples the scene at i + jitter, so the previous frame's
    // equivalent position shifts by the jitter delta.
    let previousUv = motionUv + (C.jitter - C.jitterPrev) * C.renderSizeInv;
    let pos = previousUv * C.renderSize - 0.5;
    let base = floor(pos);
    let maxCoord = vec2i(C.renderSize) - 1;
    let p00 = clamp(vec2i(base), vec2i(0), maxCoord);
    let p11 = clamp(vec2i(base) + 1, vec2i(0), maxCoord);
    let l00 = textureLoad(lumaHistoryIn, p00, 0).r;
    let l10 = textureLoad(lumaHistoryIn, vec2i(p11.x, p00.y), 0).r;
    let l01 = textureLoad(lumaHistoryIn, vec2i(p00.x, p11.y), 0).r;
    let l11 = textureLoad(lumaHistoryIn, p11, 0).r;
    // Last frame never sampled this exact position \u2014 only the four texels
    // around it, under a different jitter. An aliased edge between them can
    // land on either side, so no interpolation recovers the true value; the
    // honest prior is the whole tap range. Comparing against the closest value
    // in it reads 0 wherever jitter alone explains the difference, while a
    // genuine change (current outside its neighbours' range) still registers.
    // Interpolating instead left a measured ~0.7% still-scene firing floor on
    // edges and ~2% under SSGI's rotating pattern (example 09); this reads 0%
    // and 0.06%, with light-step detection unchanged.
    let scale = hostRatio * conditioning;
    let tapMin = min(min(l00, l10), min(l01, l11)) * scale;
    let tapMax = max(max(l00, l10), max(l01, l11)) * scale;
    let previousLuma = mix(clamp(currentLuma, tapMin, tapMax), currentLuma, disocclusion);
    // The spread term keeps the interpolated value: it measures last frame's
    // own within-block contrast (issue #22's two-sided floor), which the
    // closest-value prior would collapse toward the current frame.
    let fraction = pos - base;
    let reprojected = mix(mix(l00, l10, fraction.x), mix(l01, l11, fraction.x), fraction.y) * scale;
    let previousSq = mix(reprojected * reprojected, currentSq, disocclusion);
    return vec4f(currentLuma, previousLuma, currentSq, previousSq);
}

// Relative distance of two non-negative values (1 \u2212 min/max); 0 for two blacks.
fn relativeDistance(a : f32, b : f32) -> f32 {
    let maximum = max(a, b);
    if (maximum <= 1.0e-8) { return 0.0; }
    return 1.0 - min(a, b) / maximum;
}

// Slot i of a block's memory: 8 f16 means, two per word, slot 0 the newest.
fn memorySlot(words : vec4u, index : u32) -> f32 {
    let pair = unpack2x16float(words[index / 2u]);
    return select(pair.x, pair.y, (index & 1u) == 1u);
}

// How far the block's current mean is from what its memory explains: the
// distance to the stored means' [min, max], or 1 (memory does not apply, the
// previous-frame comparison alone decides) when this frame's jump exceeds
// SHADING_MEMORY_JUMP_GAIN \xD7 the largest jump the memory holds. An all-zero
// memory (allocation, or the detector re-enabled) suppresses nothing on its
// first frame, since every jump from 0 is 1 and it holds none; memoryUpdate
// then restarts it rather than keeping its zeros.
fn memoryDistance(words : vec4u, current : f32) -> f32 {
    var lo = 3.0e38;
    var hi = -3.0e38;
    var flicker = 0.0;
    var newer = memorySlot(words, 0u);
    for (var i = 0u; i < SHADING_MEMORY_SLOTS; i++) {
        let value = memorySlot(words, i);
        lo = min(lo, value);
        hi = max(hi, value);
        flicker = max(flicker, relativeDistance(newer, value));
        newer = value;
    }
    if (relativeDistance(current, memorySlot(words, 0u)) > SHADING_MEMORY_JUMP_GAIN * flicker) {
        return 1.0;
    }
    return relativeDistance(current, clamp(current, lo, hi));
}

fn halfBits(value : f32) -> u32 {
    return pack2x16float(vec2f(min(value, 65000.0), 0.0)) & 0xffffu;
}

// Pushes the current mean into slot 0 \u2014 a 16-bit funnel shift across the four
// words drops the oldest \u2014 or restarts the memory from it. An all-zero memory
// is empty and restarts too: pushed instead, its zeros would stay in the range
// for 8 frames with a stored jump of 1 (m vs 0), so the jump gate never trips
// and any darkening inside [0, m] reads as no change (measured: Q18's light
// step fully hidden 2\u20134 frames after re-enabling the detector, NEXT-STEPS \xA714).
// For a genuinely black block a restart to zeros is the same memory.
fn memoryUpdate(words : vec4u, current : f32, restart : bool) -> vec4u {
    let bits = halfBits(current);
    if (restart || all(words == vec4u(0u))) {
        let both = bits | (bits << 16u);
        return vec4u(both, both, both, both);
    }
    return vec4u(
        (words.x << 16u) | bits,
        (words.y << 16u) | (words.x >> 16u),
        (words.z << 16u) | (words.y >> 16u),
        (words.w << 16u) | (words.z >> 16u),
    );
}

// Relative difference of two block means, gated by the scale's base floor
// plus the block's own contrast-scaled flicker allowance. The contrast is the
// within-frame spread of BOTH frames over their joint mean. Measuring it on
// the current frame alone made the gate one-sided: a thin bright feature that
// this jitter phase missed leaves a block with no spread (cv = 0, base floor
// only) against a previous frame that hit it, so the block fired at full
// strength exactly when its content vanished (issue #22, NEXT-STEPS \xA79 \u2014 the
// same artefact was most of the still-scene block speckle on Q1/Q12 and the
// motion false positives on Q4). The between-frame shift is deliberately left
// out of the spread, so a genuine change on a flat surface does not raise its
// own floor. The memory distance can only lower the difference.
fn scaleResponse(sums : vec4f, count : f32, floorBase : f32, memory : f32) -> f32 {
    let maximum = max(sums.x, sums.y);
    if (maximum <= 1.0e-5) { return 0.0; }
    let means = sums.xy / count;
    let variances = max(sums.zw / count - means * means, vec2f(0.0));
    let cv = sqrt(0.5 * (variances.x + variances.y)) / max(0.5 * (means.x + means.y), 1.0e-4);
    let floorValue = floorBase + SHADING_FLOOR_CV * cv;
    let relative = min(1.0 - min(sums.x, sums.y) / maximum, memory);
    return smoothstep(floorValue, floorValue * 3.0, relative);
}

@compute @workgroup_size(8, 8)
fn main(
    @builtin(global_invocation_id) gid : vec3u,
    @builtin(local_invocation_id) lid : vec3u,
    @builtin(local_invocation_index) lidx : u32,
) {
    // Hoisted once per invocation \u2014 the source-style candidate reloaded these
    // 1\xD71 texels inside every reduction tap, which dominated its cost.
    let frameInfo = textureLoad(exposureTex, vec2i(0), 0);
    frameReset = hasFlag(FLAG_RESET) || hasFlag(FLAG_SHADING_PRIME) || frameInfo.a > 0.5;
    let hostPrev = textureLoad(exposurePrevTex, vec2i(0), 0).b;
    let hostRatio = select(1.0, frameInfo.b / hostPrev, hostPrev > 1.0e-4 && frameInfo.b > 1.0e-4);
    let conditioning = max(frameInfo.r, 1.0e-4);
    // Block memory is kept free of both exposures, so it survives their changes.
    let memoryScale = 1.0 / (conditioning * select(1.0, frameInfo.b, frameInfo.b > 1.0e-4));

    //* Fine Sums + Luma History (2\xD72 render block per thread)
    let origin = vec2i(gid.xy) * 2;
    let maxCoord = vec2i(C.renderSize) - 1;
    var sums0 = vec4f(0.0);
    var moving = select(0.0, 1.0, frameReset);
    for (var y = 0; y < 2; y++) {
        for (var x = 0; x < 2; x++) {
            let coord = clamp(origin + vec2i(x, y), vec2i(0), maxCoord);
            // History stays in the caller's host domain; host + conditioning
            // are applied to both sides of the comparison only.
            let hostLuma = luma(textureLoad(inputColor, coord, 0).rgb);
            textureStore(lumaHistoryOut, origin + vec2i(x, y), vec4f(hostLuma, 0.0, 0.0, 0.0));
            let motion = textureLoad(dilatedMotion, coord, 0).xy;
            let disocclusion = clamp(textureLoad(masks, coord, 0).r, 0.0, 1.0);
            let still = length(motion * C.renderSize) < SHADING_MEMORY_STILL_PX && disocclusion < 0.5;
            moving = max(moving, select(1.0, 0.0, still));
            sums0 += lumaPair(coord, hostLuma * conditioning, hostRatio, conditioning, motion, disocclusion);
        }
    }
    tileSums[lidx] = sums0;
    tileMoving[lidx] = moving;
    workgroupBarrier();

    // Grid guards sit AFTER the barrier: every invocation must reach it
    // (uniform control flow), and out-of-range texture writes above are no-ops.
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let outputSize = vec2u(textureDimensions(shadingChangeOut));
    if (any(gid.xy >= outputSize)) { return; }

    //* Coarse Sums (workgroup-local: 4\xD74 render per mid, 8\xD78 per coarse)
    let base1 = (lid.xy / 2u) * 2u;
    var sums1 = vec4f(0.0);
    var moving1 = 0.0;
    for (var y = 0u; y < 2u; y++) {
        for (var x = 0u; x < 2u; x++) {
            let index = (base1.y + y) * 8u + base1.x + x;
            sums1 += tileSums[index];
            moving1 = max(moving1, tileMoving[index]);
        }
    }

    let base2 = (lid.xy / 4u) * 4u;
    var sums2 = vec4f(0.0);
    var moving2 = 0.0;
    for (var y = 0u; y < 4u; y++) {
        for (var x = 0u; x < 4u; x++) {
            let index = (base2.y + y) * 8u + base2.x + x;
            sums2 += tileSums[index];
            moving2 = max(moving2, tileMoving[index]);
        }
    }

    //* Block Memory \u2014 every thread reads its blocks; one thread per block
    //* (the block's top-left) advances them. Ping-ponged, so no read races a write.
    let midRows = i32(ceil(C.renderSize.y / 4.0));
    let midCoord = vec2i(gid.xy / 2u);
    let coarseCoord = vec2i(gid.xy / 4u) + vec2i(0, midRows);
    let midWords = textureLoad(blockMemoryIn, midCoord, 0);
    let coarseWords = textureLoad(blockMemoryIn, coarseCoord, 0);
    let midMean = sums1.x / 16.0 * memoryScale;
    let coarseMean = sums2.x / 64.0 * memoryScale;
    let midMemory = select(memoryDistance(midWords, midMean), 1.0, moving1 > 0.5);
    let coarseMemory = select(memoryDistance(coarseWords, coarseMean), 1.0, moving2 > 0.5);
    if (all((lid.xy & vec2u(1u)) == vec2u(0u))) {
        textureStore(blockMemoryOut, midCoord, memoryUpdate(midWords, midMean, moving1 > 0.5));
    }
    if (all((lid.xy & vec2u(3u)) == vec2u(0u))) {
        textureStore(blockMemoryOut, coarseCoord, memoryUpdate(coarseWords, coarseMean, moving2 > 0.5));
    }

    //* Resolve \u2014 strongest floor-gated mean-ratio across the coarse scales.
    let response = max(
        scaleResponse(sums1, 16.0, SHADING_FLOOR_MID, midMemory),
        scaleResponse(sums2, 64.0, SHADING_FLOOR_COARSE, coarseMemory),
    );
    textureStore(shadingChangeOut, vec2i(gid.xy), vec4f(response, 0.0, 0.0, 1.0));
}
`);function $t(i){return e=>{let t=i.createTexture({label:e.label,size:{width:e.width,height:e.height},format:e.format,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.COPY_SRC});return{gpu:t,handle:t,destroy:()=>t.destroy()}}}var Ht=new Map;function Vt(i){if(i.perspective!==void 0)return i.perspective;if(i.projection)return i.projection[15]===0;throw new Error("@pmndrs/upscaler: FrameCamera needs `perspective` or a `projection` matrix.")}var Wt=new Set(["r16float","r32float","rg16float","rg32float","rgba16float","rgba32float"]);function qt(i,e){let t=i.startsWith("depth");return e==="linear"?Wt.has(i)?null:`@pmndrs/upscaler: depthMode 'linear' expects a float color texture holding view distance in .r (r32float recommended), got '${i}'`+(t?" \u2014 a hardware depth texture needs depthMode 'hardware'.":"."):i!=="r32float"&&i!=="r16float"?null:`@pmndrs/upscaler: the depth input is '${i}', not a depth texture \u2014 linear view depth needs depthMode: 'linear' (device depth in a float texture is not supported).`}var Xt=1<<19;function Yt(i,e){return i*e<=Xt}function Ae(i){let e=i.limits;return e.maxComputeInvocationsPerWorkgroup>=256&&e.maxComputeWorkgroupSizeX>=256&&e.maxBindGroups>=2}function Kt(i,e){return{primeShading:e.shading&&!i.shading}}var V=class{constructor(e){a(this,"settings"),a(this,"_device"),a(this,"_allocate"),a(this,"_motionScale"),a(this,"_rcasShader"),a(this,"_spatialRcasShader"),a(this,"_shadingChangeShader"),a(this,"_depthClipShader"),a(this,"_exposureShader"),a(this,"_exposureMetering"),a(this,"_accumulateShader"),a(this,"_crossFrameReconstruct"),a(this,"_constantsEarly"),a(this,"_constantsLate"),a(this,"_timer",null),a(this,"_gpuTiming"),a(this,"_linearSampler"),a(this,"_blitPass"),a(this,"_easuPass"),a(this,"_rcasPass"),a(this,"_spatialRcasPass"),a(this,"_reconstructPass"),a(this,"_reconstructLinearPass"),a(this,"_depthClipPass"),a(this,"_reprojectBuffer",null),a(this,"_reprojectData"),a(this,"_accumulatePass"),a(this,"_exposurePass"),a(this,"_everyTexelExposure",null),a(this,"_everyTexelRequest",null),a(this,"_everyTexelPreparation",null),a(this,"_everyTexelFailed",!1),a(this,"_everyTexelActive",!1),a(this,"_generateReactivePass"),a(this,"_shadingChangePass"),a(this,"_debugPass"),a(this,"_path","temporal"),a(this,"_depthMode","hardware"),a(this,"_displayWidth",0),a(this,"_displayHeight",0),a(this,"_renderWidth",0),a(this,"_renderHeight",0),a(this,"_ratio",1),a(this,"_jitter"),a(this,"_jitterEnabled",!0),a(this,"_jitterOut",{x:0,y:0}),a(this,"_jitterPreviousOut",{x:0,y:0}),a(this,"_frameUndispatched",!1),a(this,"_frameIndex",0),a(this,"_pendingReset",!0),a(this,"_warnedMsaa",!1),a(this,"_historyIndex",0),a(this,"_depthIndex",0),a(this,"_initialized",!1),a(this,"_generation",0),a(this,"_deviceLost",!1),a(this,"_passes",new Map),a(this,"_requests",new Map),a(this,"_failures",new Map),a(this,"_effectiveSettings"),a(this,"_shadingEncoded",!1),a(this,"_debugActive",!1),a(this,"_output",null),a(this,"_outputGPU",null),a(this,"_history",null),a(this,"_locks",null),a(this,"_dilatedDepth",null),a(this,"_reconstructedDepth",null),a(this,"_scatterIndex",0),a(this,"_frameResetSignal",null),a(this,"_dilatedMotion",null),a(this,"_masks",null),a(this,"_easuOutput",null),a(this,"_exposure",null),a(this,"_reactiveDummy",null),a(this,"_reactiveGenerated",null),a(this,"_shadingLumaHistory",null),a(this,"_shadingSignal",null),a(this,"_shadingBlockMemory",null),a(this,"_shadingMemoryStale",!1),a(this,"_shadingPrime",!1),a(this,"_holdOptionalPass"),a(this,"_guideTex",{dilatedMotion:null,dilatedDepth:null,masks:null,reactiveGenerated:null,shadingSignal:null,exposure:null,locks:null,history:null}),a(this,"_guides",null),a(this,"_latestDepthWrite",0),a(this,"_latestHistoryWrite",0),a(this,"_guidesPending",!1),this._device=e.device,this._allocate=e.allocateTexture??$t(e.device),this._motionScale=e.motionScale??[.5,-.5],this.settings=e.settings??{sharpness:.8,rcasDenoise:!1,maxAccumulation:24,exposure:1,autoExposure:!0,lockThinFeatures:!0,detectShadingChanges:!0,debugView:L.None},this._effectiveSettings={...this.settings},this._gpuTiming=e.gpuTiming??!1,this._rcasShader=e._rcasShader??Gt,this._spatialRcasShader=e._spatialRcasShader??null,this._shadingChangeShader=e._shadingChangeShader??null,this._depthClipShader=e._depthClipShader??null,this._exposureShader=e._exposureShader??null,this._exposureMetering=e._exposureMetering??null,this._accumulateShader=e._accumulateShader??null,this._crossFrameReconstruct=e._crossFrameReconstruct??null,this._reprojectData=e._reprojectData??null,this._holdOptionalPass=e._holdOptionalPass??null}static isSupported(e){let t=e.limits;return t.maxBindGroups>=1&&t.maxBindingsPerBindGroup>=13&&t.maxSampledTexturesPerShaderStage>=9&&t.maxStorageTexturesPerShaderStage>=3&&t.maxStorageBuffersPerShaderStage>=2&&t.maxUniformBuffersPerShaderStage>=1&&t.maxSamplersPerShaderStage>=1&&t.maxUniformBufferBindingSize>=re.SIZE&&t.maxComputeWorkgroupSizeX>=8&&t.maxComputeWorkgroupSizeY>=8&&t.maxComputeInvocationsPerWorkgroup>=64&&t.maxComputeWorkgroupStorageSize>=1280}prepare(){this._ensureResources();let e=this._deviceLost?Promise.reject(new Error("@pmndrs/upscaler: GPU device lost.")):this._queuePreparation(!0);return e.catch(()=>{}),e}get isReady(){return this._initialized&&!this._deviceLost&&this._mandatoryPasses().every(e=>this._passes.has(e))}get activeDebugView(){return this._effectiveSettings.debugView}_ensureResources(){var e;if(this._initialized)return;let t=this._device;this._deviceLost=!1;let r=this._generation;t.lost.then(()=>{r===this._generation&&(this._deviceLost=!0)}),this._constantsEarly=new re(t,"upscale-constants-early"),this._constantsLate=new re(t,"upscale-constants-late"),this._gpuTiming&&(this._timer=new Me(t)),this._linearSampler=t.createSampler({label:"upscale-linear-clamp",magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),(e=this._crossFrameReconstruct)!=null&&e.cameraCompensated&&(this._reprojectBuffer=t.createBuffer({label:"upscale-reproject",size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})),this._jitter=new se(this._ratio),this._initialized=!0}_mandatoryPasses(){if(this._path==="bilinear")return["blit"];if(this._path==="spatial")return["easu","spatialRcas","blit"];let e=this._depthMode==="linear"?"reconstructLinear":"reconstruct",t=this._crossFrameReconstruct?[e]:[e,"depthClip"];return this._path==="guides"?t:[...t,"accumulate","exposure","generateReactive","rcas","blit"]}_everyTexelWanted(){return this._path!=="temporal"||this._everyTexelFailed||this._exposureMetering==="taps"||!Ae(this._device)?!1:this._exposureMetering!==null||Yt(this._renderWidth,this._renderHeight)}_prepareEveryTexel(){var e;if(this._exposureMetering!==null&&this._exposureMetering!=="taps"&&!Ae(this._device)&&this._everyTexelFail(new Error("the device lacks 256-invocation workgroups")),!this._everyTexelWanted())return Promise.resolve();let t=this._generation;if(!this._everyTexelRequest){let l=this._exposureMetering??"every-texel";this._everyTexelRequest=oe.create(this._device,l.startsWith("every-quad")?"quad":"texel",!l.endsWith("-no-deadband")).then(h=>t!==this._generation?null:this._everyTexelExposure=h)}let r=this._renderWidth,s=this._renderHeight,o=`${r}x${s}`;if(((e=this._everyTexelPreparation)==null?void 0:e.key)===o)return this._everyTexelPreparation.promise;let n=this._everyTexelRequest.then(l=>l?.resize(r,s)).catch(l=>{t===this._generation&&this._everyTexelFail(l)});return this._everyTexelPreparation={key:o,promise:n},n}_everyTexelFail(e){var t;this._everyTexelFailed||(this._everyTexelFailed=!0,(t=this._everyTexelExposure)==null||t.dispose(),this._everyTexelExposure=null,console.warn("@pmndrs/upscaler: every-texel exposure metering is unavailable; metering with the 1024 taps for this instance.",e))}_requestPass(e,t){var r;if(this._passes.has(e))return Promise.resolve();if(this._failures.has(e)){if(!t)return Promise.reject(this._failures.get(e));this._failures.delete(e),this._requests.delete(e)}let s=this._requests.get(e);if(s)return s;let o={blit:["blit",At],easu:["easu",Ot],rcas:["rcas",this._rcasShader],spatialRcas:["rcas",this._spatialRcasShader??this._rcasShader],reconstruct:["reconstruct",((r=this._crossFrameReconstruct)==null?void 0:r.shader)??Nt],reconstructLinear:["reconstruct-linear",zt],depthClip:["depth-clip",this._depthClipShader??Ft],accumulate:["accumulate",this._accumulateShader??Mt],exposure:["exposure",this._exposureShader??_t],generateReactive:["gen-reactive",Dt],shadingChange:["shading-change",this._shadingChangeShader??jt],debug:["debug",It]},[n,l]=o[e],h=this._generation,d=st.create(this._device,n,l).then(u=>{if(h!==this._generation||this._deviceLost)throw new Error("@pmndrs/upscaler: preparation cancelled by disposal or device loss.");switch(this._passes.set(e,u),e){case"blit":this._blitPass=u;break;case"easu":this._easuPass=u;break;case"rcas":this._rcasPass=u;break;case"spatialRcas":this._spatialRcasPass=u;break;case"reconstruct":this._reconstructPass=u;break;case"reconstructLinear":this._reconstructLinearPass=u;break;case"depthClip":this._depthClipPass=u;break;case"accumulate":this._accumulatePass=u;break;case"exposure":this._exposurePass=u;break;case"generateReactive":this._generateReactivePass=u;break;case"shadingChange":this._shadingChangePass=u;break;case"debug":this._debugPass=u;break}}).catch(u=>{throw h===this._generation&&!this._failures.has(e)&&(this._failures.set(e,u),console.error("@pmndrs/upscaler: failed to prepare "+n,u)),u});return this._requests.set(e,d),d}_queuePreparation(e){let t=this._mandatoryPasses();return this._path==="temporal"&&(this.settings.detectShadingChanges&&t.push("shadingChange"),this.settings.debugView!==L.None&&t.push("debug")),Promise.all([...t.filter(r=>!this._passes.has(r)).map(r=>this._requestPass(r,e)),this._prepareEveryTexel()]).then(()=>{})}_startDispatch(){var e;if(!this.isReady)throw ue(this,"Upscaler",this._deviceLost?"device-lost":"preparing");this._queuePreparation(!1).catch(()=>{});let t=l=>{var h;return((h=this._holdOptionalPass)==null?void 0:h.call(this,l))===!0},r=this._path==="temporal"&&this.settings.detectShadingChanges&&this._passes.has("shadingChange")&&!t("shadingChange"),s=this._path==="temporal"&&this.settings.debugView!==L.None&&this._passes.has("debug")&&!t("debug"),o=this._everyTexelWanted()&&((e=this._everyTexelExposure)==null?void 0:e.ready)===!0&&!t("everyTexel"),n=Kt({shading:this._shadingEncoded,debug:this._debugActive,everyTexel:this._everyTexelActive},{shading:r});this._shadingPrime=n.primeShading,this._debugActive=s,this._everyTexelActive=o,this._effectiveSettings={...this.settings,detectShadingChanges:r,debugView:s?this.settings.debugView:L.None}}configure(e){var t;this._ensureResources(),(t=this._timer)==null||t.reset(),this._path=e.path??"temporal";let r=e.depthMode??"hardware";if(r!=="hardware"&&r!=="linear")throw new Error(`@pmndrs/upscaler: unknown depthMode '${String(r)}' (expected 'hardware' or 'linear').`);if(r==="linear"&&this._crossFrameReconstruct)throw new Error("@pmndrs/upscaler: the bench cross-frame reconstruct identities read hardware depth only.");if(this._depthMode=r,this._jitterEnabled=e.jitter??!0,this._displayWidth=Math.max(1,Math.floor(e.displayWidth)),this._displayHeight=Math.max(1,Math.floor(e.displayHeight)),e.renderWidth&&e.renderHeight)this._renderWidth=Math.max(1,Math.floor(e.renderWidth)),this._renderHeight=Math.max(1,Math.floor(e.renderHeight)),this._ratio=this._displayWidth/this._renderWidth;else{this._ratio=e.customUpscaleRatio??Fe(e.qualityMode??O.Quality);let s=Rt(this._displayWidth,this._displayHeight,this._ratio);this._renderWidth=s.width,this._renderHeight=s.height}this._jitter.setRatio(this._ratio),this._allocateTextures(),this.resetHistory(),this._queuePreparation(!1).catch(()=>{})}get renderWidth(){return this._renderWidth}get renderHeight(){return this._renderHeight}get displayWidth(){return this._displayWidth}get displayHeight(){return this._displayHeight}get upscaleRatio(){return this._ratio}get jitterPhaseCount(){return this._jitter.phaseCount}get jitter(){return this._readJitter(this._jitterOut,!1)}get jitterPrevious(){return this._readJitter(this._jitterPreviousOut,!0)}get jitterPhase(){return this._jittering?this._jitter.phaseIndex:0}get _jittering(){return this._initialized&&this._path==="temporal"&&this._jitterEnabled}_readJitter(e,t){if(!this._jittering)return e.x=0,e.y=0,e;let[r,s]=t?this._jitter.previous:this._jitter.current;return e.x=r,e.y=s,e}get output(){if(!this._output)throw this._path==="guides"?new Error("@pmndrs/upscaler: the 'guides' path produces no upscaled output \u2014 consume the guides bundle instead (upscaler.guides)."):new Error("@pmndrs/upscaler: configure() must run before outputTexture is used.");return this._output.handle}get guides(){if(!this._guides)throw new Error("@pmndrs/upscaler: guides are only available on the temporal or guides paths, after configure().");return this._guides}get guidesPending(){return this._guidesPending}get gpuTimings(){var e;return((e=this._timer)==null?void 0:e.timings)??Ht}get gpuTiming(){return this._gpuTiming}set gpuTiming(e){var t;e!==this._gpuTiming&&(this._gpuTiming=e,this._initialized&&(e?this._timer=new Me(this._device):((t=this._timer)==null||t.dispose(),this._timer=null)))}resetHistory(){this._pendingReset=!0,this._jitter.reset(),this._frameUndispatched=!1}beginFrame(){return this._jittering?(this._frameUndispatched&&this._jitter.retreat(),this._jitter.advance(),this._frameUndispatched=!0,this.jitter):null}dispatch(e,t){var r,s,o;this._stageFrame(e,t);let n=this._device.createCommandEncoder({label:"upscale"});(r=this._timer)==null||r.beginFrame(this._frameIndex),this._encodeFrame(n,e),(s=this._timer)==null||s.resolve(n),this._device.queue.submit([n.finish()]),(o=this._timer)==null||o.readback(),this._endFrame()}encode(e,t,r){this._stageFrame(t,r),this._encodeFrame(e,t),this._endFrame()}_stageFrame(e,t){if(this._startDispatch(),this._path==="guides")throw new Error("@pmndrs/upscaler: the 'guides' path has no upscale \u2014 drive it with dispatchGuides().");if(this._guidesPending)throw new Error("@pmndrs/upscaler: a split frame is in flight \u2014 finish it with dispatchUpscale() instead of dispatch().");if(!this._output||!this._outputGPU)throw new Error("@pmndrs/upscaler: configure() must run before dispatch().");this._frameUndispatched=!1,this._path==="temporal"&&this._writeConstants(this._constantsEarly,e,t),this._writeConstants(this._constantsLate,e,t)}_encodeFrame(e,t){let r=t.color;switch(this._checkMsaa(r,"color"),this._path){case"bilinear":this._encodeBlit(e,r.createView(),this._exposure[0].createView(),r.createView());break;case"spatial":this._encodeSpatial(e,r);break;case"temporal":this._encodeTemporal(e,r,t);break}}_endFrame(){this._frameIndex++,this._pendingReset=!1,this._frameResetSignal=null,this._path==="temporal"&&(this._historyIndex=1-this._historyIndex,this._depthIndex=1-this._depthIndex)}dispatchGuides(e,t){var r,s,o;this._stageGuides(e,t);let n=this._device.createCommandEncoder({label:"upscale-guides"});(r=this._timer)==null||r.beginFrame(this._frameIndex),this._encodeGuides(n,e),(s=this._timer)==null||s.resolve(n),this._device.queue.submit([n.finish()]),(o=this._timer)==null||o.readback(this._path==="guides"),this._endGuides()}encodeGuides(e,t,r){this._stageGuides(t,r),this._encodeGuides(e,t),this._endGuides()}_stageGuides(e,t){if(this._startDispatch(),this._path!=="temporal"&&this._path!=="guides")throw new Error(`@pmndrs/upscaler: dispatchGuides() requires the temporal or guides path (got '${this._path}').`);if(!this._dilatedMotion)throw new Error("@pmndrs/upscaler: configure() must run before dispatchGuides().");if(this._guidesPending)throw new Error("@pmndrs/upscaler: dispatchGuides() already ran this frame \u2014 finish with dispatchUpscale().");this._frameUndispatched=!1,this._writeConstants(this._constantsEarly,e,t)}_endGuides(){this._path==="guides"?(this._frameIndex++,this._pendingReset=!1,this._frameResetSignal=null,this._depthIndex=1-this._depthIndex):this._guidesPending=!0}dispatchUpscale(e,t){var r,s,o;this._stageUpscale(e,t);let n=this._device.createCommandEncoder({label:"upscale-late"});(r=this._timer)==null||r.beginFrame(this._frameIndex),this._checkMsaa(e.color,"color"),this._encodeLate(n,e.color,e),(s=this._timer)==null||s.resolve(n),this._device.queue.submit([n.finish()]),(o=this._timer)==null||o.readback(),this._endUpscale()}encodeUpscale(e,t,r){this._stageUpscale(t,r),this._checkMsaa(t.color,"color"),this._encodeLate(e,t.color,t),this._endUpscale()}_stageUpscale(e,t){if(!this.isReady)throw new Error("@pmndrs/upscaler: await init() (or prepare()) before dispatchUpscale().");if(this._path!=="temporal")throw new Error(`@pmndrs/upscaler: dispatchUpscale() requires the temporal path (got '${this._path}').`);if(!this._guidesPending)throw new Error("@pmndrs/upscaler: call dispatchGuides() first (or use the all-in-one dispatch()).");if(!this._output||!this._outputGPU)throw new Error("@pmndrs/upscaler: configure() must run before dispatchUpscale().");this._writeConstants(this._constantsLate,e,t)}_endUpscale(){this._guidesPending=!1,this._frameIndex++,this._pendingReset=!1,this._frameResetSignal=null,this._historyIndex=1-this._historyIndex,this._depthIndex=1-this._depthIndex}dispose(){var e,t,r,s,o;this._generation++,this._passes.clear(),this._requests.clear(),this._failures.clear(),this._shadingEncoded=!1,this._debugActive=!1,this._destroyTextures(),(e=this._constantsEarly)==null||e.dispose(),(t=this._constantsLate)==null||t.dispose(),(r=this._reprojectBuffer)==null||r.destroy(),(s=this._everyTexelExposure)==null||s.dispose(),this._everyTexelExposure=null,this._everyTexelRequest=null,this._everyTexelPreparation=null,this._everyTexelActive=!1,(o=this._timer)==null||o.dispose(),this._timer=null,this._initialized=!1}_encodeBlit(e,t,r,s){var o;let n=this._blitPass.createBindGroup([{buffer:this._constantsLate.buffer},t,this._linearSampler,r,this._outputView(),s]),l=e.beginComputePass({label:"upscale-blit",timestampWrites:(o=this._timer)==null?void 0:o.passDescriptor("blit")});this._blitPass.dispatch(l,n,this._displayWidth,this._displayHeight),l.end()}_encodeSpatial(e,t){var r;let s=this._easuPass.createBindGroup([{buffer:this._constantsLate.buffer},t.createView(),this._easuOutput.createView()]),o=e.beginComputePass({label:"upscale-easu",timestampWrites:(r=this._timer)==null?void 0:r.passDescriptor("easu")});this._easuPass.dispatch(o,s,this._displayWidth,this._displayHeight),o.end();let n=this._exposure[0].createView();this._effectiveSettings.sharpness>0?this._encodeRcas(e,this._easuOutput.createView(),n,this._easuOutput.createView()):this._encodeBlit(e,this._easuOutput.createView(),n,this._easuOutput.createView())}_encodeTemporal(e,t,r){if(!r.depth||!r.velocity)throw new Error("@pmndrs/upscaler: the temporal path requires depth and velocity inputs.");this._encodeGuides(e,{depth:r.depth,velocity:r.velocity,resetTexture:r.resetTexture}),this._encodeLate(e,t,r)}_encodeGuides(e,t){var r,s;let o=t.depth,n=t.velocity;this._checkMsaa(o,"depth"),this._checkMsaa(n,"velocity");let l=qt(o.format,this._depthMode);if(l)throw new Error(l);let h=o.createView(o.format.includes("stencil")?{aspect:"depth-only"}:void 0),d=this._dilatedDepth[this._depthIndex],u=this._dilatedDepth[1-this._depthIndex];this._latestDepthWrite=this._depthIndex,this._frameResetSignal=t.resetTexture??null;let f=this._renderWidth,c=this._renderHeight;if(this._crossFrameReconstruct){this._encodeCrossFrameReconstruct(e,h,n,u,d);return}this._scatterIndex=1-this._scatterIndex;let p=this._reconstructedDepth[this._scatterIndex],g=this._reconstructedDepth[1-this._scatterIndex],y=this._depthMode==="linear"?this._reconstructLinearPass:this._reconstructPass,w=y.createBindGroup([{buffer:this._constantsEarly.buffer},h,n.createView(),d.createView(),this._dilatedMotion.createView(),{buffer:p}]),E=e.beginComputePass({label:"upscale-reconstruct",timestampWrites:(r=this._timer)==null?void 0:r.passDescriptor("reconstruct")});y.dispatch(E,w,f,c),E.end();let C=this._depthClipPass.createBindGroup([{buffer:this._constantsEarly.buffer},d.createView(),this._dilatedMotion.createView(),{buffer:p},this._masks.createView(),{buffer:g},(this._frameResetSignal??this._reactiveDummy).createView()]),R=e.beginComputePass({label:"upscale-depth-clip",timestampWrites:(s=this._timer)==null?void 0:s.passDescriptor("depthClip")});this._depthClipPass.dispatch(R,C,f,c),R.end()}_encodeCrossFrameReconstruct(e,t,r,s,o){var n;let l=[{buffer:this._constantsEarly.buffer},t,r.createView(),s.createView(),o.createView(),this._dilatedMotion.createView(),this._masks.createView()];this._reprojectBuffer&&(this._writeReproject(),l.push({buffer:this._reprojectBuffer}));let h=this._reconstructPass.createBindGroup(l),d=e.beginComputePass({label:"upscale-reconstruct",timestampWrites:(n=this._timer)==null?void 0:n.passDescriptor("reconstruct")});this._reconstructPass.dispatch(d,h,this._renderWidth,this._renderHeight),d.end()}_writeReproject(){this._device.queue.writeBuffer(this._reprojectBuffer,0,this._reprojectData())}_encodeLate(e,t,r){var s,o,n,l,h,d;let u=this._dilatedDepth[this._depthIndex],f=this._history[this._historyIndex];this._latestHistoryWrite=1-this._historyIndex;let c=this._history[1-this._historyIndex],p=this._locks[this._historyIndex],g=this._locks[1-this._historyIndex],y=this._exposure[this._historyIndex],w=this._exposure[1-this._historyIndex],E;if(r.reactiveOpaqueColor){let v=this._reactiveDummy.createView();if(r.reactive){let m=r.reactive;if(m===this._reactiveGenerated)throw new Error("@pmndrs/upscaler: `reactive` must not be the generated mask itself (guides.reactive) while `reactiveOpaqueColor` is set \u2014 the generator writes that texture. Pass one of the two, not both.");v=m.createView()}let M=r.reactiveOpaqueColor,H=this._generateReactivePass.createBindGroup([{buffer:this._constantsLate.buffer},M.createView(),t.createView(),this._reactiveGenerated.createView(),v]),_=e.beginComputePass({label:"upscale-gen-reactive",timestampWrites:(s=this._timer)==null?void 0:s.passDescriptor("genReactive")});this._generateReactivePass.dispatch(_,H,this._renderWidth,this._renderHeight),_.end(),E=this._reactiveGenerated.createView()}else r.reactive?E=r.reactive.createView():E=this._reactiveDummy.createView();let C=r.exposureTexture?r.exposureTexture.createView():this._reactiveDummy.createView(),R=r.preExposureTexture?r.preExposureTexture.createView():this._reactiveDummy.createView(),x=(r.resetTexture??this._frameResetSignal??this._reactiveDummy).createView(),U=e.beginComputePass({label:"upscale-exposure",timestampWrites:(o=this._timer)==null?void 0:o.passDescriptor("exposure")});if(this._effectiveSettings.autoExposure&&!r.exposureTexture&&this._everyTexelActive&&(n=this._everyTexelExposure)!=null&&n.ready)this._everyTexelExposure.encodePass(U,{constants:this._constantsLate.buffer,color:t.createView(),sampler:this._linearSampler,previous:y.createView(),next:w.createView(),external:C,host:R,reset:x});else{let v=this._exposurePass.createBindGroup([{buffer:this._constantsLate.buffer},t.createView(),this._linearSampler,y.createView(),w.createView(),C,R,x]);this._exposurePass.dispatch(U,v,8,8)}U.end();let F=this._reactiveDummy.createView();if(!this._effectiveSettings.detectShadingChanges)this._shadingMemoryStale=!0,this._shadingEncoded=!1;else{let v=this._shadingBlockMemory[this._historyIndex];this._shadingMemoryStale&&(this._shadingMemoryStale=!1,this._device.queue.writeTexture({texture:v},new Uint8Array(v.width*v.height*16),{bytesPerRow:v.width*16},{width:v.width,height:v.height}));let M=this._shadingLumaHistory[this._historyIndex],H=this._shadingLumaHistory[1-this._historyIndex],_=this._shadingChangePass.createBindGroup([{buffer:this._constantsLate.buffer},t.createView(),M.createView(),this._dilatedMotion.createView(),w.createView(),y.createView(),H.createView(),this._shadingSignal.createView(),this._masks.createView(),v.createView(),this._shadingBlockMemory[1-this._historyIndex].createView()]),m=e.beginComputePass({label:"upscale-shading-change",timestampWrites:(l=this._timer)==null?void 0:l.passDescriptor("shadingChange")});this._shadingChangePass.dispatch(m,_,Math.max(1,Math.ceil(this._renderWidth/2)),Math.max(1,Math.ceil(this._renderHeight/2))),m.end(),F=this._shadingSignal.createView(),this._shadingEncoded=!0}let j=this._accumulatePass.createBindGroup([{buffer:this._constantsLate.buffer},t.createView(),this._dilatedMotion.createView(),this._masks.createView(),f.createView(),this._linearSampler,c.createView(),p.createView(),g.createView(),w.createView(),E,y.createView(),F]),$=e.beginComputePass({label:"upscale-accumulate",timestampWrites:(h=this._timer)==null?void 0:h.passDescriptor("accumulate")});if(this._accumulatePass.dispatch($,j,this._displayWidth,this._displayHeight),$.end(),this._effectiveSettings.debugView!==L.None){let v=this._debugPass.createBindGroup([{buffer:this._constantsLate.buffer},this._dilatedMotion.createView(),this._masks.createView(),u.createView(),c.createView(),g.createView(),w.createView(),t.createView(),E,this._outputView()]),M=e.beginComputePass({label:"upscale-debug",timestampWrites:(d=this._timer)==null?void 0:d.passDescriptor("output")});this._debugPass.dispatch(M,v,this._displayWidth,this._displayHeight),M.end()}else this._effectiveSettings.sharpness>0?this._encodeRcas(e,c.createView(),w.createView(),g.createView()):this._encodeBlit(e,c.createView(),w.createView(),g.createView())}_encodeRcas(e,t,r,s){var o;let n=this._path==="spatial"?this._spatialRcasPass:this._rcasPass,l=n.createBindGroup([{buffer:this._constantsLate.buffer},t,r,this._outputView(),s]),h=e.beginComputePass({label:"upscale-rcas",timestampWrites:(o=this._timer)==null?void 0:o.passDescriptor("rcas")});n.dispatch(h,l,this._displayWidth,this._displayHeight),h.end()}_checkMsaa(e,t){this._warnedMsaa||e.sampleCount<=1||(this._warnedMsaa=!0,console.warn(`@pmndrs/upscaler: the ${t} input is multisampled (sampleCount=${e.sampleCount}). FSR does its own anti-aliasing \u2014 feed it an aliased, single-sample, jittered render with MSAA disabled. Multisampled inputs are not supported.`))}_outputView(){return this._outputGPU.createView({baseMipLevel:0,mipLevelCount:1})}_baseFlags(e){let t=0;return this._pendingReset&&(t|=Pe),e.reversedDepth&&(t|=at),t}_writeConstants(e,t,r){e.setRenderSize(this._renderWidth,this._renderHeight),e.setDisplaySize(this._displayWidth,this._displayHeight);let s=this.jitter,o=this.jitterPrevious;e.setJitter(s.x,s.y,o.x,o.y),e.setMotionScale(this._motionScale[0],this._motionScale[1]),e.setDepthNearFar(r.near,r.far),e.setSharpness(Math.min(1,Math.max(0,this._effectiveSettings.sharpness))),e.setMaxAccumulation(Math.max(1,this._effectiveSettings.maxAccumulation)),e.setExposure(this._effectiveSettings.exposure),e.setDeltaTime(t.deltaTime??1/60),e.setFrameIndex(this._frameIndex),e.setDebugMode(this._effectiveSettings.debugView);let n=this._baseFlags(r);t.reset&&(this._pendingReset=!0,n|=Pe),Vt(r)&&(n|=nt),this._path==="temporal"&&(n|=ot),this._effectiveSettings.lockThinFeatures&&(n|=lt),this._effectiveSettings.autoExposure&&(n|=ut),this._shadingPrime?n|=ft:this._effectiveSettings.detectShadingChanges&&(n|=ct),(t.reactive||t.reactiveOpaqueColor)&&(n|=ht),t.exposureTexture&&(n|=pt),this._effectiveSettings.rcasDenoise&&(n|=dt),e.setFlags(n),e.upload()}_createTexture(e,t,r,s,o=0){return this._device.createTexture({label:`upscale-${e}`,size:{width:t,height:r},format:s,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING|o})}_createSharedTexture(e,t,r,s){return this._allocate({label:`upscale-${e}`,width:t,height:r,format:s})}_allocateTextures(){this._destroyTextures();let e=this._renderWidth,t=this._renderHeight,r=this._displayWidth,s=this._displayHeight,o=this._path==="guides";if(!o){this._output=this._createSharedTexture("output",r,s,"rgba16float"),this._outputGPU=this._output.gpu;let n=this._createSharedTexture("exposure-0",1,1,"rgba16float"),l=this._createSharedTexture("exposure-1",1,1,"rgba16float");this._guideTex.exposure=[n,l],this._exposure=[n.gpu,l.gpu]}if(this._reactiveDummy=this._device.createTexture({label:"upscale-reactive-dummy",size:{width:1,height:1},format:"r8unorm",usage:GPUTextureUsage.TEXTURE_BINDING}),this._path==="spatial"&&(this._easuOutput=this._createTexture("easu-output",r,s,"rgba16float")),this._path==="temporal"||o){let n=this._createSharedTexture("dilated-depth-0",e,t,"r32float"),l=this._createSharedTexture("dilated-depth-1",e,t,"r32float");this._guideTex.dilatedDepth=[n,l],this._dilatedDepth=[n.gpu,l.gpu];let h=this._createSharedTexture("dilated-motion",e,t,"rgba16float");this._guideTex.dilatedMotion=h,this._dilatedMotion=h.gpu;let d=this._createSharedTexture("masks",e,t,"rgba8unorm");if(this._guideTex.masks=d,this._masks=d.gpu,!this._crossFrameReconstruct){let u=f=>{let c=this._device.createBuffer({label:`upscale-reconstructed-depth-${f}`,size:e*t*4,usage:GPUBufferUsage.STORAGE,mappedAtCreation:!0});return new Uint32Array(c.getMappedRange()).fill(2139095040),c.unmap(),c};this._reconstructedDepth=[u(0),u(1)]}this._latestDepthWrite=this._depthIndex}if(this._path==="temporal"){let n=this._createSharedTexture("history-0",r,s,"rgba16float"),l=this._createSharedTexture("history-1",r,s,"rgba16float");this._guideTex.history=[n,l],this._history=[n.gpu,l.gpu];let h=this._createSharedTexture("locks-0",r,s,"rgba16float"),d=this._createSharedTexture("locks-1",r,s,"rgba16float");this._guideTex.locks=[h,d],this._locks=[h.gpu,d.gpu];let u=this._createSharedTexture("reactive-gen",e,t,"rgba8unorm");this._guideTex.reactiveGenerated=u,this._reactiveGenerated=u.gpu,this._latestHistoryWrite=this._historyIndex,this._shadingLumaHistory=[this._createTexture("shading-luma-0",e,t,"r32float"),this._createTexture("shading-luma-1",e,t,"r32float")];let f=this._createSharedTexture("shading-signal",Math.max(1,Math.ceil(e/2)),Math.max(1,Math.ceil(t/2)),"r32float");this._guideTex.shadingSignal=f,this._shadingSignal=f.gpu;let c=Math.max(1,Math.ceil(e/4)),p=Math.max(1,Math.ceil(t/4)+Math.ceil(t/8));this._shadingBlockMemory=[this._createTexture("shading-memory-0",c,p,"rgba32uint",GPUTextureUsage.COPY_DST),this._createTexture("shading-memory-1",c,p,"rgba32uint",GPUTextureUsage.COPY_DST)],this._shadingMemoryStale=!1}this._guides=this._path==="temporal"||o?this._buildGuides():null}_buildGuides(){let e=this;return{get dilatedMotion(){return e._guideTex.dilatedMotion.handle},get dilatedDepth(){return e._guideTex.dilatedDepth[e._latestDepthWrite].handle},get previousDepth(){return e._guideTex.dilatedDepth[1-e._latestDepthWrite].handle},get disocclusion(){return e._guideTex.masks.handle},get reactive(){var t;return((t=e._guideTex.reactiveGenerated)==null?void 0:t.handle)??null},get shadingChange(){var t;return((t=e._guideTex.shadingSignal)==null?void 0:t.handle)??null},get exposure(){var t;return((t=e._guideTex.exposure)==null?void 0:t[e._latestHistoryWrite].handle)??null},get lockStatus(){var t;return((t=e._guideTex.locks)==null?void 0:t[e._latestHistoryWrite].handle)??null},get history(){var t;return((t=e._guideTex.history)==null?void 0:t[e._latestHistoryWrite].handle)??null}}}_destroyTextures(){var e,t,r,s,o,n,l,h,d,u,f,c;(e=this._output)==null||e.destroy(),this._output=null,this._outputGPU=null,(t=this._easuOutput)==null||t.destroy(),this._easuOutput=null;let p=this._guideTex;(r=p.dilatedMotion)==null||r.destroy(),(s=p.masks)==null||s.destroy(),(o=p.reactiveGenerated)==null||o.destroy(),(n=p.shadingSignal)==null||n.destroy(),(l=p.dilatedDepth)==null||l.forEach(g=>g.destroy()),(h=p.exposure)==null||h.forEach(g=>g.destroy()),(d=p.locks)==null||d.forEach(g=>g.destroy()),(u=p.history)==null||u.forEach(g=>g.destroy()),this._guideTex={dilatedMotion:null,dilatedDepth:null,masks:null,reactiveGenerated:null,shadingSignal:null,exposure:null,locks:null,history:null},this._guides=null,this._guidesPending=!1,this._history=null,this._locks=null,this._dilatedDepth=null,(f=this._reconstructedDepth)==null||f.forEach(g=>g.destroy()),this._reconstructedDepth=null,this._dilatedMotion=null,this._masks=null,this._exposure=null,this._reactiveGenerated=null,this._shadingSignal=null,(c=this._reactiveDummy)==null||c.destroy(),this._reactiveDummy=null,this._shadingLumaHistory&&(this._shadingLumaHistory.forEach(g=>g.destroy()),this._shadingLumaHistory=null),this._shadingBlockMemory&&(this._shadingBlockMemory.forEach(g=>g.destroy()),this._shadingBlockMemory=null)}};import*as D from"./three.min.js";import{StorageTexture as cr,RTTNode as ii,Node as si,NodeUpdateType as ai,TSL as hr}from"./three.min.js";import{TSL as Jt}from"./three.min.js";var{velocity:Qt,mrt:Zt,output:er,uniform:tr,mix:rr,texture:ir,convertToTexture:sr,nodeObject:ar,passTexture:nr,pass:or}=Jt;import{NoColorSpace as dr,RGBAFormat as He,HalfFloatType as pr,UnsignedByteType as fr,RedFormat as mr,FloatType as gr,NearestFilter as Ve,Matrix4 as he,Vector2 as li,DataTexture as ui}from"./three.min.js";var lr=Object.defineProperty,ur=(i,e,t)=>e in i?lr(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,S=(i,e,t)=>ur(i,typeof e!="symbol"?e+"":e,t);function _r(i){let e=i.backend,t=e?.device;if(!t)throw new Error("@pmndrs/upscaler: renderer has no GPUDevice. Await renderer.init() and ensure the WebGPU backend is active (not the WebGL fallback).");return t}function T(i,e){var t;let r=(t=i.backend.get(e))==null?void 0:t.texture;if(!r)throw new Error(`@pmndrs/upscaler: no GPUTexture behind "${e.name||e.uuid}". Render to it once or call renderer.initTexture(texture) before dispatching.`);return r}function vr(i){return e=>{let t=new cr(e.width,e.height);switch(t.name=e.label,t.colorSpace=dr,t.generateMipmaps=!1,e.format){case"r32float":t.format=mr,t.type=gr,t.minFilter=Ve,t.magFilter=Ve;break;case"rgba8unorm":t.format=He,t.type=fr;break;case"rgba16float":t.format=He,t.type=pr;break}return i.initTexture(t),{gpu:T(i,t),handle:t,destroy:()=>t.dispose()}}}function xr(i,e,t,r,s){let o=i.view,n={camera:i,view:o?{...o}:null};if(o!=null&&o.enabled)o.offsetX+=e*o.width/r,o.offsetY+=t*o.height/s;else{let l=o??{enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};l.enabled=!0,l.fullWidth=r,l.fullHeight=s,l.offsetX=e,l.offsetY=t,l.width=r,l.height=s,i.view=l}return i.updateProjectionMatrix(),n}function yr(i){let{camera:e,view:t}=i;t===null?e.view=null:e.view?Object.assign(e.view,t):e.view={...t},e.updateProjectionMatrix()}var br=new Map,We=Object.freeze({x:0,y:0}),Z=class{constructor(e){S(this,"settings",{sharpness:.8,rcasDenoise:!1,maxAccumulation:24,exposure:1,autoExposure:!0,lockThinFeatures:!0,detectShadingChanges:!0,debugView:L.None}),S(this,"unjitteredProjectionMatrix",new he),S(this,"_renderer"),S(this,"_internal"),S(this,"_core",null),S(this,"_gpuTiming"),S(this,"_viewSnapshot",null),S(this,"_frame",{near:.1,far:1e3,perspective:!0,reversedDepth:!1}),S(this,"_reprojectData",new Float32Array(8)),S(this,"_prevViewMatrix",new he),S(this,"_relativeView",new he),S(this,"_hasPrevView",!1),S(this,"_frameCamera",null);let{renderer:t,gpuTiming:r,...s}=e;this._renderer=t,this._gpuTiming=r??!1,this._internal=s}static isSupported(e){return V.isSupported(e)}init(){return this.prepare()}prepare(){return this._ensureCore().prepare()}get isReady(){var e;return((e=this._core)==null?void 0:e.isReady)??!1}get activeDebugView(){var e;return((e=this._core)==null?void 0:e.activeDebugView)??L.None}_ensureCore(){var e;if(this._core)return this._core;let t=this._renderer,r={...this._internal,device:_r(t),allocateTexture:vr(t),gpuTiming:this._gpuTiming,settings:this.settings,_reprojectData:(e=this._internal._crossFrameReconstruct)!=null&&e.cameraCompensated?()=>this._writeReproject():void 0};return this._core=new V(r),this._core}configure(e){this._ensureCore().configure(e)}get renderWidth(){var e;return((e=this._core)==null?void 0:e.renderWidth)??0}get renderHeight(){var e;return((e=this._core)==null?void 0:e.renderHeight)??0}get displayWidth(){var e;return((e=this._core)==null?void 0:e.displayWidth)??0}get displayHeight(){var e;return((e=this._core)==null?void 0:e.displayHeight)??0}get upscaleRatio(){var e;return((e=this._core)==null?void 0:e.upscaleRatio)??1}get jitterPhaseCount(){var e;return((e=this._core)==null?void 0:e.jitterPhaseCount)??Y(1)}get jitter(){var e;return((e=this._core)==null?void 0:e.jitter)??We}get jitterPrevious(){var e;return((e=this._core)==null?void 0:e.jitterPrevious)??We}get jitterPhase(){var e;return((e=this._core)==null?void 0:e.jitterPhase)??0}get outputTexture(){if(!this._core)throw new Error("@pmndrs/upscaler: configure() must run before outputTexture is used.");return this._core.output}get guides(){if(!this._core)throw new Error("@pmndrs/upscaler: guides are only available on the temporal or guides paths, after configure().");return this._core.guides}get guidesPending(){var e;return((e=this._core)==null?void 0:e.guidesPending)??!1}get gpuTimings(){var e;return((e=this._core)==null?void 0:e.gpuTimings)??br}get gpuTiming(){return this._gpuTiming}set gpuTiming(e){this._gpuTiming=e,this._core&&(this._core.gpuTiming=e)}get _timer(){return this._core?this._core._timer:null}resetHistory(){var e;(e=this._core)==null||e.resetHistory()}beginFrame(e){this._restoreView(),e.updateProjectionMatrix(),this.unjitteredProjectionMatrix.copy(e.projectionMatrix);let t=this._core,r=t?.beginFrame();!t||!r||(this._viewSnapshot=xr(e,r.x,r.y,t.renderWidth,t.renderHeight))}endFrame(e){this._restoreView()}_restoreView(){this._viewSnapshot&&(yr(this._viewSnapshot),this._viewSnapshot=null)}dispatch(e,t){this._readyCore().dispatch(this._resolveInputs(e),this._frameInfo(t))}dispatchGuides(e,t){let r=this._readyCore(),s={depth:T(this._renderer,e.depth),velocity:T(this._renderer,e.velocity),reset:e.reset,resetTexture:e.resetTexture&&T(this._renderer,e.resetTexture),deltaTime:e.deltaTime};r.dispatchGuides(s,this._frameInfo(t))}dispatchUpscale(e,t){if(!this._core)throw new Error("@pmndrs/upscaler: await init() before dispatchUpscale().");this._core.dispatchUpscale(this._resolveInputs(e),this._frameInfo(t))}dispose(){var e;(e=this._core)==null||e.dispose(),this._core=null}_readyCore(){if(!this._core)throw ue(this,"Upscaler","preparing");return this._core}_resolveInputs(e){let t=this._renderer;return{color:T(t,e.color),depth:e.depth&&T(t,e.depth),velocity:e.velocity&&T(t,e.velocity),reactive:e.reactive&&T(t,e.reactive),reactiveOpaqueColor:e.reactiveOpaqueColor&&T(t,e.reactiveOpaqueColor),exposureTexture:e.exposureTexture&&T(t,e.exposureTexture),preExposureTexture:e.preExposureTexture&&T(t,e.preExposureTexture),reset:e.reset,resetTexture:e.resetTexture&&T(t,e.resetTexture),deltaTime:e.deltaTime}}_frameInfo(e){this._frameCamera=e;let t=this._frame;return t.near=e.near,t.far=e.far,t.perspective=e.isPerspectiveCamera===!0,t.reversedDepth=this._renderer.reversedDepthBuffer===!0,t}_writeReproject(){let e=this._frameCamera;e.updateMatrixWorld();let t=e.matrixWorldInverse;this._hasPrevView||this._prevViewMatrix.copy(t);let r=this._relativeView.multiplyMatrices(this._prevViewMatrix,e.matrixWorld).elements,s=this.unjitteredProjectionMatrix.elements,o=e.isPerspectiveCamera===!0,n=this._reprojectData;return n[0]=-r[2],n[1]=-r[6],n[2]=-r[10],n[3]=-r[14],n[4]=1/s[0],n[5]=1/s[5],n[6]=o?s[8]:-s[12],n[7]=o?s[9]:-s[13],this._prevViewMatrix.copy(t),this._hasPrevView=!0,n}};function wr(i){let e=i.OnBeforeRenderPipeline,t=i.OnAfterRenderPipeline;return typeof e!="function"||typeof t!="function"?null:{onBefore:e,onAfter:t}}var ci=wr(hr);export{Z as Upscaler};
