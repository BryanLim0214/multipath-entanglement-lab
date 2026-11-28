# Vendored libraries and fonts

Everything the presentation loads at talk time is in this folder, so it runs offline from a local server. Versions were pinned and installed from npm on 2026-11-27, then copied here unchanged. Each license file sits next to its library.

| Library | Version | License | npm package |
|---|---|---|---|
| three.js (WebGPU build, TSL, `examples/jsm/tsl`) | 0.187.0 | MIT | three |
| three.js loaders (`examples/jsm/loaders/GLTFLoader.js` and the modules it imports, `utils/BufferGeometryUtils.js` and `utils/SkeletonUtils.js`, plus `libs/meshopt_decoder.module.js` from meshoptimizer, MIT) | 0.187.0 | MIT | three |
| GSAP (core, CSSPlugin, CustomEase, SplitText, Observer, Draggable, InertiaPlugin, MotionPathPlugin) | 3.15.1 | GSAP Standard no-charge license | gsap |
| Tone.js (UMD build) | 15.1.22 | MIT | tone |
| camera-controls | 3.1.2 | MIT | camera-controls |
| Lenis | 1.3.29 | MIT | lenis |
| lil-gui (only with `?debug`) | 0.21.0 | MIT | lil-gui |
| Fraunces variable (all axes, latin) | 5.3.0 | OFL-1.1 | @fontsource-variable/fraunces |
| Atkinson Hyperlegible, JetBrains Mono | as in `quantumlab/vendor/SOURCES.md` | OFL-1.1 | copied from quantumlab |

## sha256

```
763d48168876ebd5b4ca75f10e9b25c6a4187d8dcf4a1c002fa44029e8169f89  camera-controls/camera-controls.module.js
d175c34ca3b4fb17d0568627ef8fd9363ae6f63f9ffdc97d4da71f0d7f3473ee  camera-controls/LICENSE
d64ba838ef5472bba248620ec4fd8b5aa7cf0db2908e0bb230600caf279ba7bc  fonts/atkinson-hyperlegible-latin-400-normal.woff2
140e2bd25a7315c8a062508391426b0d8c3297400c947b8d847be28f73a199f0  fonts/atkinson-hyperlegible-latin-700-normal.woff2
04a14ea380db53a35a3ec651934b21061234685bb604d30aac82663b5d9e539b  fonts/fraunces-latin-full-italic.woff2
7e744849028e2219e2aa1bc467dc4032980dc4487c9c3da3010081cd72d3b103  fonts/fraunces-latin-full-normal.woff2
14425ba9c695763c1547f48a206b7aa60350a33ae23de09f0407877f3fcd89eb  fonts/jetbrains-mono-latin-400-normal.woff2
cd3384cafac6f2bddc3955273958a2e029f97027c8037ac539ef5744a77b579e  fonts/OFL-fraunces.txt
6afa874c23bb783a5f7dfac7f3ae22b72758b2d78c083e10faa1cbee406b0c36  gsap/CSSPlugin.js
e1c03ebbb2857826f0fe4fccd764581ef43431a9835dff08724c799ea472740e  gsap/CustomEase.js
ca235da2cf3c4941c195153fb02e1e81c97ec263bd39c7098eb4bd39b4b0fa0f  gsap/Draggable.js
731756fb6a7cae2fa6878ac15a3030a4c2721c1c1b3f1c909431066eb4deef55  gsap/gsap-core.js
070038235ba75ec2186d054ebd83ae94e6de6a971f5d3f3d6cd1037551f94faa  gsap/index.js
be67a418e8fcdb2891b944528cc52412dfdfaaeb5b9171366fb80cc3ad499472  gsap/InertiaPlugin.js
e92f11558ac2ecfcc418bef759f62fb7355772985fe182fb1337c5bd4672e04e  gsap/LICENSE-NOTE.txt
9c205a8965d932b12dcdfba82d4d8f1ec6221207da08541a203e7b33ab3a268d  gsap/MotionPathPlugin.js
c452c4663239849fea4d4a5cd71735d601abbf014bd0449a78267b8675894c69  gsap/Observer.js
af5842848530b4f645a822a08813c52789982e1d895189f0b3faeb034070225e  gsap/README.md
61492fbbeca1f5cb6e966fb1ea32d0619cde5b6b42c612560dc25cb928210702  gsap/SplitText.js
602a41daf550aba49af7c15dccb5411e67f26a1fd34202e2afa2b50bf633730a  lenis/lenis.mjs
bba15b1137346a73ed8c35e7f20961a69e0ed842d956a50339240c3e7b08c089  lenis/LICENSE
8cf4a9691239b14c715613ed8e41580d18ee433c862e263058393b35be6c8e53  lil-gui/LICENSE.md
5b5a58e43dd6690f4a7b9bb3dd3caf7c58430a793855c9be8f3323bed94cc5a7  lil-gui/lil-gui.esm.js
613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578  three/build/three.core.js
d8f3cdb8b85b799a5631bd9a8d77e185d88ce1eb1bb051f48b332728a5423e3f  three/build/three.tsl.js
eafead3154ec06093f3108bddceab360f048a6fcebd7c085d5aae0ab5404bd25  three/build/three.webgpu.js
d428e73a000057c6c94bfcedc3412d0c2dc14ca8800e88553aab05113ad2bf19  three/examples/jsm/libs/meshopt_decoder.module.js
532ac726e120039acbcd6cf54328c57acbf7b438176afaa6951257126d11bff1  three/examples/jsm/loaders/GLTFLoader.js
43b3b06ac84989747d9ccb4271d9ee1e279cc6ba2fd5fc44e4a5f0c9f25b4d33  three/examples/jsm/tsl/display/AfterImageNode.js
14261befda8498cf001777f5b7bae095bccc5724f9ea2d89afce48dda19eb324  three/examples/jsm/tsl/display/AnaglyphPassNode.js
39d761974c1d2c257c2dfd7a701c03085e3a98109ae339c55211f242421f47e4  three/examples/jsm/tsl/display/BilateralBlurNode.js
0ad018923d435e489d0b24d9ec18bac8ebb9417424aa5e39b8d5bd2cbb37c2a4  three/examples/jsm/tsl/display/BleachBypass.js
e7a39bf41581b5ada6463dfd2e571c6fff27648e459cc0d7fd13d64bbcf0f6ea  three/examples/jsm/tsl/display/BloomNode.js
fa6f4ce3c9b1205fa3cc8a9da7783e57405402b6aa62a4bd984a8b0ac5ded115  three/examples/jsm/tsl/display/boxBlur.js
240c2a1cc3451ec7d5ec26244547c27e9b70c9485e38ff7a833970b4f112a2c0  three/examples/jsm/tsl/display/ChromaticAberrationNode.js
14ab41f50d2db4c12af73c283940aa8633bbf5cad007037a61e569f7ff781aab  three/examples/jsm/tsl/display/CRT.js
44aeca26663902ee38bf1876b9071f6e793c5cd4f1e6cc785a5a3274d7ca2593  three/examples/jsm/tsl/display/DenoiseNode.js
dcd7ee0e9166c9667bf5ff1dd24a3e4c9e5eec984c913e63b05436c60263accb  three/examples/jsm/tsl/display/depthAwareBlend.js
63adcf205b903ca202a0a2c3b0ed4d230ddac1e761b580e76e23ab3ed18cf80e  three/examples/jsm/tsl/display/depthAwareBlur.js
4f01cf44b4dbaa4d66b391ffb82cc7f911bd3253f43a10f5277150b516e048c2  three/examples/jsm/tsl/display/DepthOfFieldNode.js
3bd8c39a28ca1d011518b48f40fa5b373941bdad5f3475c403a117827315c021  three/examples/jsm/tsl/display/DotScreenNode.js
e9f2dfb50de3d1ac9a320aa479b656693d7a6d9f67e5429e547e56b86a475680  three/examples/jsm/tsl/display/FilmNode.js
f968f97cd733a97c51bbe3bf06c495a280be53fe0da95b5b8fd8781208447d47  three/examples/jsm/tsl/display/FSR1Node.js
fe11c77f90f9eac220a382a6796b7ee8a49d41603c6813d9271b29dbe39469d5  three/examples/jsm/tsl/display/FXAANode.js
7da1d6c70f4af9f601d6a7714fbcc43330fb1d03c8ce73d15554c1d4657c7c7a  three/examples/jsm/tsl/display/GaussianBlurNode.js
0cf7beb0067e5424c1e011e28f19b171e99614209f24998fca032f568a3156bb  three/examples/jsm/tsl/display/GodraysNode.js
ea946e1d8281ccf14cd19b3cd8b3e5ad387ff20320427e7153fdd884ce8da081  three/examples/jsm/tsl/display/GTAONode.js
864086dd94d5af61095a2d9b72ea716033b7dd247db43530bdecc548c436ff92  three/examples/jsm/tsl/display/hashBlur.js
bdc3178097fef93fb5f55e46658e85b3762028964b0b617b10ba58b79cf841d9  three/examples/jsm/tsl/display/ImportanceSampledEnvironment.js
7c194303250f91cfb426c43688c7b5f2a3cea023a9031197bb6405600ca6f558  three/examples/jsm/tsl/display/lensDirt.js
ccc3caad7338b13573303320f714ea4cb9f73399b187fd942fc332daf9e98918  three/examples/jsm/tsl/display/LensflareNode.js
4cac4576d02e58197645343216b98a5c6f75e6af338b118e30369e0ffdc8af7e  three/examples/jsm/tsl/display/Lut3DNode.js
7646495fb9e43921bf62c660d6b30f881805130b12061d42c98430d79d31ac91  three/examples/jsm/tsl/display/MotionBlur.js
42560d87bc3ad9b9028ac911cc58dd7a63312e629c958ba5727c348223cc1a60  three/examples/jsm/tsl/display/OITPassNode.js
be219bf906ceae9c649f2e42f3b13670a113877deefcb1ae769501c6c9db11b1  three/examples/jsm/tsl/display/OutlineNode.js
97edb8f2e077dac196c6ae8ecde5ac8c57fca57b5475e3447b9c0e40c4367908  three/examples/jsm/tsl/display/ParallaxBarrierPassNode.js
babd4f3e7a00a331d4937d4384eb9c8443aa134efc0143f29c4718c0e32882cf  three/examples/jsm/tsl/display/PixelationPassNode.js
119ca9cc1522349087fb35e44bcfbbe97fcc37cfb5d8449255d7538c2e834b6f  three/examples/jsm/tsl/display/radialBlur.js
c3f71175f6c8dad815b5f6e5b1564746df9977ae4cf24e3c04a8979b7c836b4f  three/examples/jsm/tsl/display/RecurrentDenoiseNode.js
de951eddc8889ed140bba52fd0605641a5705ff23ed178dc5407285e21ccb8de  three/examples/jsm/tsl/display/RetroPassNode.js
21d99112267b541b88e11d497e62a0a81168c35f698f0e51d83c4ac6d496d82e  three/examples/jsm/tsl/display/RGBShiftNode.js
b4afc21bd4737938726634782908d067148eaa38ea1c5e851eea9dcd1b61bd69  three/examples/jsm/tsl/display/Sepia.js
92080a3c8f3e348b757ab22360de84d3f83340f8688fefd559df12c9a7f81aea  three/examples/jsm/tsl/display/Shape.js
a37199e243658d4bad1021c021a6250b6379a64c18d0e9def30616cad83ccb3b  three/examples/jsm/tsl/display/SharpenNode.js
397ca1a38d5f31681c86705df052271eaff230b52848f768b6dd9ed482f4ae0a  three/examples/jsm/tsl/display/SMAANode.js
51ae15849c3d106d311d6a4937259cc1b44d758ef0eed33ca67c1dafa75d747b  three/examples/jsm/tsl/display/SobelOperatorNode.js
af5a9246db4c2a39b87231484bb92bb20b045694239b36d0cea4aa6cddf17a07  three/examples/jsm/tsl/display/SSAAPassNode.js
fb4d8b406d4f22de5a5f1eab4f4f565a9bc8b26a49827d2e18aa5e61f25c9f59  three/examples/jsm/tsl/display/SSAONode.js
3385643e022570e0b9998342952528ee2a39e8b36a5e0d0440b67f70a6c824d8  three/examples/jsm/tsl/display/SSGINode.js
3f59131d1682a9f0738e7e84060d526286c43566df141239d11401e87a8d2480  three/examples/jsm/tsl/display/SSRNode.js
c9bb8550a9dc7c0cfc345c6a07662c6a5bacd03613bf742dbabb6b2c47811848  three/examples/jsm/tsl/display/SSSNode.js
73b251c115047353f9b863a3108f75dd538331e5b37190a4fe8db95ec0eeed63  three/examples/jsm/tsl/display/StereoCompositePassNode.js
ef1f023a3d0c32dc5932a6781e34ceeba722274718bd4356ffe9e108418e7e60  three/examples/jsm/tsl/display/StereoPassNode.js
b5f0f0e226065a708aa225bcaeaf0054d0872eafa3d6766b14a44308a5812c07  three/examples/jsm/tsl/display/TAAUNode.js
26c34f6d90ec93f8aad178aaa0b0b8266a5434c17cc0ea95e4d3c3aeaf322b6c  three/examples/jsm/tsl/display/TemporalReprojectNode.js
c1e253f9953b90534b1604e4e8afd8a0a7f4865ecc29697068df050c2e1c25e2  three/examples/jsm/tsl/display/TRAANode.js
8dd4ee4aad409f2c230985f752df73ee62cfd631567013f6bc428e9a0a4df3d0  three/examples/jsm/tsl/display/TransitionNode.js
b630754af89855a58daf082a3ca677007b1089912de61a3bdeb68c38c3da3c04  three/examples/jsm/tsl/lighting/ClusteredLightsNode.js
8cfab42184c74daeb48abfdb416fa6f0ff002cdb224900ce44a64ebf3961fdf4  three/examples/jsm/tsl/lighting/data/AmbientLightDataNode.js
2b395d961f6cbf32e8a337d012ba12743c2ecc6f2621c964dfbbae07ea0bf577  three/examples/jsm/tsl/lighting/data/DirectionalLightDataNode.js
db581633bcb015ec0ef0e33d1f056937e07eee5efb3f878c4380c7932da91119  three/examples/jsm/tsl/lighting/data/HemisphereLightDataNode.js
aa2284f8c5d054eb76153e1a020e133444d8f0abbcc4c4cf968e83624d103267  three/examples/jsm/tsl/lighting/data/PointLightDataNode.js
57a363f325326cdf64deb4a0c63538a9059017de3d8a11a7066e4d5858be295e  three/examples/jsm/tsl/lighting/data/SpotLightDataNode.js
85023f1c202ccfec0abfbd74cd697c289e60012be647598a1f123d0a4a5abcee  three/examples/jsm/tsl/lighting/DynamicLightsNode.js
29354f1e40dde26a76d130822b6812d984d68b38f4d3b11b6c2e69f470ff10b5  three/examples/jsm/tsl/lighting/LightProbeGridNode.js
1ceb3621b979abd8467417e4e7afc73547b40381af8d5530c572aec16295c452  three/examples/jsm/tsl/math/Bayer.js
d09cf996ecafc662bd49994d70f4510c537dbf1e757895f47fdd4a336196cc78  three/examples/jsm/tsl/math/curlNoise.js
58d0caf9e6c52227e3696674879cbcb674ab9d049b93a24694c18c07708fcbac  three/examples/jsm/tsl/math/voronoiNoise.js
eee8b9db1929b45cc693c990f2ec41bb208f3c964eddb5c266da801fe920a229  three/examples/jsm/tsl/shadows/TileShadowNode.js
96be24fc4a87324df79c7b55c0bc7f944468468696712381de38cd099ff82cef  three/examples/jsm/tsl/shadows/TileShadowNodeHelper.js
f94d148e9514dbc9b7a748d4500b466d04fe2438c98ba00e49723f78ba5f8519  three/examples/jsm/tsl/utils/GroundedSkybox.js
b8163dbf9359e5b14b6573abc63e83f1ae9c795b9a67f98dcc81410c3aaba38a  three/examples/jsm/tsl/utils/Raymarching.js
a235650eba39528ff10f987c497552c65a3affc4633591f34aae24b4ae98a20b  three/examples/jsm/tsl/utils/RNoise.js
858acf10e2324dce9b5b6265e7855ca5edb2c7772a162bbe901321df9d3658dd  three/examples/jsm/tsl/utils/SoftParticles.js
55b5b399aa03e5b384dee384a57e8bcc17372a1c200ccf11634ac3317f9b5bed  three/examples/jsm/tsl/utils/SpecularHelpers.js
f1a9b0530383c20bbeceda2c4276d6e676130ca9bea71c74a3373bf35a637bb7  three/examples/jsm/tsl/utils/TAAUtils.js
48371f10c418aa8bea3dc2068e436a539802b355ed14d326a3f8f11c41c75605  three/examples/jsm/tsl/WebGLNodesHandler.js
7bda2a8ba836b2bcf67cb938d4b9e1bb5d1b1bc616817103ed858c0b58296ce7  three/examples/jsm/utils/BufferGeometryUtils.js
b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f  three/examples/jsm/utils/SkeletonUtils.js
8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc  three/LICENSE
391ed5af60b7b5d1f74b31040c5fa645e6e238f3d9b4c971941a262a675bbdcd  tone/LICENSE.md
e290952fa43d9a7a780182a83c6fccf44d79cb7ae2cba102ef1f2b9d98124e22  tone/Tone.js
1134a6b5614278c592b6ba0168868b7080660d76ce883600e7746fa0afe5338e  tone/Tone.js.LICENSE.txt
```
