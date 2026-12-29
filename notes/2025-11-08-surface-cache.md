# UE5 Lumen 学习笔记（一）从一面红墙看 Surface Cache
为什么射线明明打中了墙，倒影里却是一块黑？从 Card 的摆放读到光照图集。

看 Lumen 的示意图，最容易记住的是模型周围那一圈小方框。后来翻到 `FCardPageRenderData`、`FLumenPageTableEntry`，又出来一堆页表和图集。只想知道一面墙是什么颜色，怎么绕了这么远？

想象在墙边放一张白桌子。阳光从窗户照在红墙上，桌面靠墙的一侧也会微微泛红。从桌面发一条射线，问到的第一件事是它打在了哪儿。假设已经知道交点在红墙上，问题还剩一半。墙上那一点究竟有多亮？

## 拿一个方向拍墙

如果墙是平的，从正面拍一张图就能记录大部分表面。墙上要是有个很深的窗洞，正面能拍到窗台的上沿，却很难拍清楚窗洞侧壁。给窗洞换个方向再拍，覆盖就会好一些。

Card 可以理解成这样一次正交投影的描述。静态网格构建时会预先生成一组放置方式。运行时 Lumen 决定哪些区域需要分配空间，按需捕获表面，把颜色、法线、深度等数据放进图集。

Card 描述从哪儿看，页表负责把投影里的位置对应到实际分配的纹理页。于是近处需要更多细节的墙和远处只占几个像素的墙，可以用不同的分辨率保存。

## 红墙关灯以后

墙漆没换，红色的反照率还在。关掉那束阳光，墙反射到桌面上的光却应该暗下来。这也是读 Surface Cache 时要分开看的两类数据。

| 想查的量 | 它怎样变化 |
| --- | --- |
| 表面颜色、法线和深度 | 换材质、几何变化，可能需要重新捕获 |
| 表面受到的直接光 | 灯移动、遮挡物变化，都可能改变它 |
| 表面的间接光 | 还依赖其他表面回送的光，以及缓存更新进度 |

再看 `LumenSceneDirectLighting` 和 `LumenRadiosity`，前者更新直接光，后者估计表面之间传回来的间接光。照明结果可以分帧更新。射线命中时查缓存，省下的是反复在同一块墙面上求光照的工作。

## 看看窗洞里面

在编辑器里打开 Lumen 的 Surface Cache 可视化，再用下面的命令看 Card 放在了哪里。

```text
r.Lumen.Visualize.CardPlacement 1
```

如果窗洞内壁出现没有覆盖的粉色区域，就能解释为什么追踪可以命中，取光照时却出了问题。可以先增加这件网格的 Max Lumen Mesh Cards 做对照。若整个房间连同家具都合成了一个复杂网格，我会优先检查是否适合拆开。

还有一种更有意思的情况。表面在缓存里有覆盖，但它用相机方向控制颜色。换个方向捕获，得到的外观自然和主画面不同。多摆几张 Card 并不能替材质决定哪一种颜色才对。

## 延伸阅读

- [Epic · Lumen 的 Surface Cache 与调试视图](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine?application_version=5.7)
- [Wright 等 · Lumen，SIGGRAPH 2022 讲义](https://advances.realtimerendering.com/s2022/SIGGRAPH2022-Advances-Lumen-Wright%20et%20al.pdf)
