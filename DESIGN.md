# Open Coppice 前端设计

沿用 React Starter 的浅色绿灰、克制排版、横向分隔线和可见焦点。主题变量集中在 src/styles.css 的 Tailwind CSS `@theme`。

首页将介绍与文章搜索放在同一区域，右侧使用林地图像。知识入口用一排细线分隔的链接组织。窄屏下内容按阅读顺序堆叠。内容页采用一致的标题、工具栏和列表间距，长正文限制在合适的阅读宽度。

主要按钮使用深绿，次要导航以文字呈现。正文使用系统字体，品牌使用系统衬线字体。页面尊重减少动态效果偏好，并支持键盘焦点及跳转主内容。

首页封面 [coppice.webp](public/coppice.webp) 使用内置 ImageGen 生成，并优化为 WebP。生成提示词如下。

> Photorealistic natural editorial landscape photograph for the Open Coppice knowledge library homepage. Wide landscape image about 3:2. A quiet deciduous coppice woodland, clusters of slender multi-stem trees with emerging spring leaves, fern and moss floor and a narrow natural path softly disappearing into the middle distance. Diffuse warm morning daylight through the foliage, natural rich muted olive greens and warm brown trunks, slight film grain, authentic landscape photography with balanced deep shadows and some pale luminous areas, sophisticated understated composition. Beautiful living canopy and tall trees remain apparent when centered in a wide crop. Ground-level human perspective. No people, animals, signage, typography, graphic overlay, border, or watermark.
