# 球桌轮廓

Made with [Natural Earth](https://www.naturalearthdata.com/). Free vector and raster map data at naturalearthdata.com.

本仓库的 `courts.json` 由 [Natural Earth 1:10m Admin 1 – States, Provinces](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/) **5.1.1** 重新生成。Natural Earth 将这份原始数据置于[公共领域](https://www.naturalearthdata.com/about/terms-of-use/)。本项目的 MIT 许可适用于原创代码，不改变上游数据的权利状态。

球桌是用来打球的游戏造型，不是标准地图。生成器按桌名合并同组记录、去除内部界线，只取最大连通面的外圈，按纬度近似修正横向比例，缩放并平滑狭窄部位。最后，它搜索开球通道，按曲率和间距选择 5–7 个袋口。球桌之间独立缩放，不用于判断真实比例、方位或边界。

## 重新生成

运行游戏不需要 Python。若想复现这 34 张球桌，先下载[原始 ZIP](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_1_states_provinces.zip)，再在仓库根目录执行：

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install shapely==2.1.2 pyshp==2.3.1 numpy==2.3.5 scipy==1.17.0
python geometry.py /path/to/ne_10m_admin_1_states_provinces.zip
npm test
```

脚本只读取本地 ZIP，校验 SHA-256 后才生成 `courts.json`，无需在线服务。若上游已更新，请使用对应的历史版本，而不是跳过校验。不同平台或几何库版本可能改变简化结果，应重新检查摆球、进袋和开球测试。

- 原始 ZIP SHA-256：`efc59726337323058f9446210adc96673179cd344e053666ee3d28cb58ba2b05`
- 本次 `courts.json` SHA-256：`5f119f6872c499203260f63e3b5747790a031ce1054abc115c68013510a41a52`
