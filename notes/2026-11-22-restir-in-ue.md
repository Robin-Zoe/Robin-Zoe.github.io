# ReSTIR 原理学习笔记（五）在 UE 里跟一帧 ReSTIR
从 RenderLumenFinalGather 读到样本写回，看看 Lumen 和 NvRTX 各自给什么量打分。

把公式对到代码上时，我在一行赋值前停了很久。样本刚生成，`PDF` 存的是半球采样密度。隔了几行，里面装的却是光照亮度。再往下读，如果还按原来的意思理解这个字段，W 就怎么算都不对。

这里对照两份实现。一份是 UE 5.7 中 Lumen 的实验性 ReSTIR Gather，另一份是带有 NVIDIA 采样间接光的 UE 分支。文中的入口以我读到的版本为准。

## 在 Final Gather 处分开看

从 `LumenScreenProbeGather.cpp` 的 `RenderLumenFinalGather` 往下读。忽略与这个问题无关的分支，可以把几个入口记成下面这张表。

| 选择的路径 | 入口 | 主要工作 |
| --- | --- | --- |
| 常用的屏幕探针路径 | `RenderLumenScreenProbeGather` | 放置、追踪和积分探针 |
| Lumen 的 ReSTIR 原型 | `RenderLumenReSTIRGather` | 维护屏幕上的蓄水池，复用间接光样本 |
| NvRTX 集成的采样间接光 | `RenderSampledIndirectLighting` | 按模式走 ReSTIR GI、ReSTIR PT 或独立的实时路径追踪 |

这里每一行都是一个选择。看到了 `RenderLumenFinalGather`，还不能确定自己跑了 ReSTIR。以原型为例，`r.Lumen.ReSTIRGather` 默认关闭，`UseReSTIRGather` 还会检查硬件光追与平台支持。带 NVIDIA 集成的版本还要看前面有没有走进采样间接光的分支。

## 同一个字段，前后两次含义

打开 `LumenReSTIRGather.usf`，找到 `LumenInitialSamplingRGS`。光栅化已经提供了屏幕可见表面，射线从这里出发。沿一个半球方向追踪后，可以通过 Surface Cache 或适用的 Hit Lighting 路径取得光照。

把赋值按发生顺序抄到纸上，我会给同一个字段起两个名字。

| 时刻 | 代码里读到的量 | 公式里的含义 |
| --- | --- | --- |
| 生成方向 | `HemisphereSample.w` | 提议密度 q |
| 拿到追踪结果 | `Luminance(OutgoingRadiance)` | 标量评分 h |
| 候选入池 | `TargetPDF / InitialSample.PDF` | 权重 h / q |
| 存入选中样本 | `Reservoir.Sample.PDF` | 此时保存 h，用于后续合并 |

这条路径每个有效初始池只采一个方向。对一个正评分样本，忽略数值保护，M = 1，于是

$$
W = \frac{h/q}{1\cdot h} = \frac{1}{q}
$$

这个结果很有意思。既然 h 约掉了，为什么还要留着它？因为下一步 A 的池要和 B 的池比较。这个方向在自己的初始池里没有对手，到了相邻像素就有了。

## 复用时有没有重算整条光路

`TemporalResamplingCS` 尝试接入历史。`SpatialResamplingCS` 会检查邻居的深度和法线，并用 `CalculateJacobian` 处理连接的几何变化。两段实现并不完全对称，我读到的时间合并处把 Jacobian 取成了 1。

空间合并有个很实用的小优化。先用同一个随机数预判邻居能不能替换当前样本。启用了相应遮挡测试、换元有效、邻居又确实可能胜出时，才值得多做一次屏幕空间遮挡检查。这个短距离检查有自己的覆盖范围，无法保证整条连接在屏幕外也畅通。

走到 `UpsampleAndIntegrateCS`，可以看到样本携带的 RGB 与 W 一起使用，漫反射还要考虑接收面的法线和方向。`TemporalAccumulationCS` 处理的已经是光照信号。名字里同样有 Temporal，和前面的历史样本合并隔着一次求值。

## 换到 NVIDIA 的实现

在 `SampledIndirectLighting.cpp` 里找生成初始候选、时间合并、空间合并和最终求值的调度。看 GI 的评分，我会跳到 `GetGISampleTargetPdfForSurface`。它从当前接收面重新看向二次点，评价相应的材质响应，与传来的辐亮度组合。对普通反射材质，可以直观理解为给“这束光落在这块材质上以后有多重要”打分。

这就能解释为什么前一份实现直接拿辐亮度算亮度，而这里还要读 GBuffer。两边挑样本时使用的近似不同。把一边的评分直接拷到另一边，必须连同样本存的量和最后在哪儿乘材质一起检查，否则很容易把接收面的颜色乘两遍。

切到 PT 后，还能在空间复用里找到[前一篇的混合偏移](../hybrid-shift/)。而独立的 `RealTimePathTracer.usf` 是另一种模式。抓帧里找不到 PT 的重采样 Pass 时，先核对当前选的是哪一个。

## 我会用哪几个值查错

固定一个像素，记下初始 q 和 h，确认第一轮 W 是否符合预期。让它只借一个邻居，检查来源 M、新评分和 Jacobian。再把选中的 RGB、W 与积分结果放在一起看。

如果初始值已经不对，就留在采样阶段找单位和密度。如果只在借邻居后漏光，查新连接与可见性。如果池里的值一直很稳定，积分后才随粗糙度变亮，再看材质在哪儿参与了计算。这比在几个都叫 PDF 的变量之间来回跳容易得多。

## 延伸阅读

- [NVIDIA · RTXDI 各种采样路径的示例](https://github.com/NVIDIA-RTX/RTXDI)
- [Epic · Lumen 技术细节](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine?application_version=5.7)
- [Lin 等 · GRIS](https://research.nvidia.com/publication/2022-07_generalized-resampled-importance-sampling-foundations-restir)
