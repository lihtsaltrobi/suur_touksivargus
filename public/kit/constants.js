// The names of choices (B2299), with three.js's own numbers: the old renderers read them from our things, and saved ones hold them.
// Those the game uses, and those our things have from birth.

// The three.js whose names, fields and numbers these files keep.
export const REVISION='182'
// How a colour is laid over what is there: whole ways, sums, and what each side is multiplied by.
export const NoBlending=0,NormalBlending=1,AdditiveBlending=2,SubtractiveBlending=3,MultiplyBlending=4,CustomBlending=5
export const AddEquation=100,SubtractEquation=101,ReverseSubtractEquation=102,MinEquation=103,MaxEquation=104
export const ZeroFactor=200,OneFactor=201,SrcColorFactor=202,OneMinusSrcColorFactor=203,SrcAlphaFactor=204,OneMinusSrcAlphaFactor=205,DstAlphaFactor=206,
  OneMinusDstAlphaFactor=207,DstColorFactor=208,OneMinusDstColorFactor=209,SrcAlphaSaturateFactor=210
// Which side of a surface is drawn, and what is drawn over what.
export const FrontSide=0,BackSide=1,DoubleSide=2
export const NeverDepth=0,AlwaysDepth=1,LessDepth=2,LessEqualDepth=3,EqualDepth=4,GreaterEqualDepth=5,GreaterDepth=6,NotEqualDepth=7
export const NeverCompare=512,LessCompare=513,EqualCompare=514,LessEqualCompare=515,GreaterCompare=516,NotEqualCompare=517,GreaterEqualCompare=518,
  AlwaysCompare=519
export const AlwaysStencilFunc=519,KeepStencilOp=7680
// Materials: a mirror's share, bumps, depth as a colour.
export const MultiplyOperation=0,TangentSpaceNormalMap=0,BasicDepthPacking=3200,RGBADepthPacking=3201,NoNormalPacking=''
// Shadows, and how bright light becomes a colour of the screen.
export const PCFShadowMap=1
export const NoToneMapping=0,LinearToneMapping=1,ACESFilmicToneMapping=4,CustomToneMapping=5,AgXToneMapping=6
// Pictures: how one lies on a thing, what is past its edge, between its dots and when it is small.
export const UVMapping=300,CubeReflectionMapping=301
export const RepeatWrapping=1000,ClampToEdgeWrapping=1001,MirroredRepeatWrapping=1002
export const NearestFilter=1003,NearestMipmapNearestFilter=1004,NearestMipmapLinearFilter=1005,LinearFilter=1006,LinearMipmapNearestFilter=1007,
  LinearMipmapLinearFilter=1008
// Pictures: the kind of their numbers, and which there are of each dot.
export const UnsignedByteType=1009,ByteType=1010,ShortType=1011,UnsignedShortType=1012,IntType=1013,UnsignedIntType=1014,FloatType=1015,HalfFloatType=1016,
  UnsignedInt248Type=1020,UnsignedInt5999Type=35902,UnsignedInt101111Type=35899
export const AlphaFormat=1021,RGBFormat=1022,RGBAFormat=1023,DepthFormat=1026,DepthStencilFormat=1027,RedFormat=1028,RedIntegerFormat=1029,RGFormat=1030,
  RGIntegerFormat=1031,RGBAIntegerFormat=1033
// Colours as they are kept, and the depth a lens writes: -1..1 or 0..1.
export const NoColorSpace='',SRGBColorSpace='srgb',LinearSRGBColorSpace='srgb-linear'
export const WebGLCoordinateSystem=2000,WebGPUCoordinateSystem=2001
// How often the numbers of a shape change.
export const StaticDrawUsage=35044,DynamicDrawUsage=35048
// What a file of a model can say: strips and fans of triangles, how a movement goes from key to key; and how a skin is bound to its bones.
export const TrianglesDrawMode=0,TriangleStripDrawMode=1,TriangleFanDrawMode=2,InterpolateDiscrete=2300,InterpolateLinear=2301,AttachedBindMode='attached',
  DetachedBindMode='detached'
