// Canonical feature catalog. Build copies this module to the admin and Edge Function.
export const FEATURE_CATALOG=Object.freeze([
 ['motion.float','浮动','基础动效','free'],['motion.swing','摇摆','基础动效','free'],['motion.pulse','缩放','基础动效','free'],['motion.spin','旋转','基础动效','free'],['motion.fade','渐隐','基础动效','free'],
 ['motion.sweep','扫光','图层动效','pro'],['motion.glow','发光','图层动效','pro'],['motion.lighting','光照','图层动效','pro'],['motion.particle','粒子','图层动效','pro'],['motion.sequence','序列帧','图层动效','free'],['motion.displacement','置换','图层动效','pro'],['motion.bone','骨骼','图层动效','free'],['motion.flash','闪光','一键宏','free'],['motion.glitch','故障风','一键宏','free'],['motion.flame','火焰','一键宏','free'],['motion.lightning','闪电','一键宏','free'],['motion.explosion','爆炸','一键宏','free'],
 ['variant.sweep.hard','硬切扫光','扫光','free'],['variant.diamond','钻石光','扫光','pro'],
 ['variant.glow','发光1','发光','free'],['variant.lighting.layer','图层光源','发光','free'],['variant.lighting','自定义光源','发光','pro'],
 ['variant.particle.falling','飘落','粒子','free'],['variant.particle.emission','发射','粒子','free'],['variant.particle.flame','火焰升腾','粒子','pro'],['variant.particle.wave','波浪游动','粒子','pro'],['variant.particle.vortex','漩涡聚合','粒子','pro'],['variant.particle.sparkle','闪烁星星','粒子','pro'],
 ['variant.displacement.flutter','飘扬','置换','free'],['variant.displacement.waterRipple','水波','置换','pro'],['variant.displacement.fur','毛发飘动','置换','pro'],
 ['export.svga','SVGA','导出格式','free'],['export.sequence','序列帧','导出格式','pro'],['export.webp','WebP','导出格式','pro'],['export.gif','GIF','导出格式','pro'],['export.lottie','Lottie JSON','导出格式','pro'],['export.webm','WebM','导出格式','pro'],['export.pag','PAG','导出格式','pro']
].map(([key,label,group,defaultMode])=>Object.freeze({key,label,group,defaultMode})));
export const DEFAULT_FEATURE_POLICY=Object.freeze(Object.fromEntries(FEATURE_CATALOG.map(item=>[item.key,item.defaultMode])));
export function normalizeFeaturePolicy(value){const policy={...DEFAULT_FEATURE_POLICY};for(const key of Object.keys(policy))if(value?.[key]==='free'||value?.[key]==='pro')policy[key]=value[key];return policy;}
export function featureAllowed(key,isPro,policy){if(!Object.hasOwn(DEFAULT_FEATURE_POLICY,key))return false;return isPro===true||normalizeFeaturePolicy(policy)[key]==='free';}
