// One-based frame in navdata-streets.json. Points use x%, y% of the centered 3:2 crop, then zh and en.
// The first point is shown when the city opens.
const streetMarks = {
  "guangzhou": {"frame": 4, "points": [
    [65, 45, "丘大叔柠檬茶", "Uncle Q Lemon Tea"],
    [17.7, 53.6, "绝味鱿鱼", "Juewei Squid"],
    [29, 18, "周大福广告屏", "Chow Tai Fook billboard"],
    [29.6, 55, "橙色小吃店招", "Orange snack shop sign"],
    [84, 12, "乳鸽餐厅招牌", "Pigeon restaurant sign"],
    [79, 38, "锤糖帮手工酥糖", "Chuitangbang candy shop"]
  ]},
  "beijing": {"frame": 3, "points": [
    [23, 55, "欧米茄广告牌", "Omega billboard"],
    [71.5, 54, "中国照相馆", "China Photo Studio"],
    [84.5, 35, "王府井钟表城", "Wangfujing Watch Center"]
  ]},
  "hongkong": {"frame": 4, "points": [
    [5.5, 28, "惠康超市", "Wellcome supermarket"],
    [17, 21, "巴士禁停标志", "Bus stopping restriction"],
    [41, 25, "摩登宾馆", "Modern Hotel"],
    [66.7, 9, "龙威霓虹招牌", "Lung Wai neon sign"],
    [84, 33.5, "街道路牌", "Street name sign"]
  ]},
  "tokyo": {"frame": 4, "points": [
    [14, 50, "玻璃幕墙大楼", "Glass-fronted building"],
    [72.5, 53, "路口信号灯", "Traffic lights"],
    [80, 31, "迪奥门店", "Dior store"]
  ]},
  "boston": {"frame": 1, "points": [
    [18, 58, "左侧红砖住宅", "Brick homes on the left"],
    [83, 45, "右侧成排砖楼", "Brick row on the right"]
  ]},
  "lima": {"frame": 3, "points": [
    [17, 48, "黄色拱廊", "Yellow arcade"],
    [51, 42, "广场对面拱门", "Arched doorway"],
    [69, 34, "锥形装饰塔", "Cone-shaped decoration"],
    [91, 23, "广场棕榈树", "Plaza palms"]
  ]},
  "shanghai": {"frame": 3, "points": [
    [10, 53, "按摩店", "Massage studio"],
    [41, 48, "特色商品展销体验中心", "Regional products showroom"],
    [39, 74, "展销中心入口", "Showroom entrance"],
    [80, 57, "常熟路85弄", "Lane 85, Changshu Road"]
  ]},
  "chongqing": {"frame": 5, "points": [
    [53, 70, "林荫步道", "Shaded walkway"],
    [72, 46, "楼栋门廊", "Building portico"],
    [85, 55, "隐南滨招牌", "Yin Nanbin sign"]
  ]},
  "shangrila": {"frame": 4, "points": [
    [15, 45, "木雕门廊", "Carved wooden doorway"],
    [52, 77, "石板巷", "Stone-paved lane"],
    [67, 52, "台阶入口", "Raised doorway"],
    [48, 32, "悬挂路灯", "Hanging streetlight"]
  ]},
  "vienna": {"frame": 3, "points": [
    [19, 49, "露天咖啡座", "Outdoor café"],
    [39, 22, "铜绿穹顶", "Green dome"],
    [66, 22, "Trześniewski店招", "Trześniewski sign"],
    [87, 29, "Liska店招", "Liska sign"]
  ]},
  "kampala": {"frame": 4, "points": [
    [18, 11, "圣约瑟夫女校招牌", "St. Joseph’s Girls’ School sign"],
    [16, 38, "芒果饮料广告", "Mango drink advert"],
    [52, 80, "路边土道", "Dirt footpath"]
  ]},
  "sydney": {"frame": 3, "points": [
    [8, 40, "街边广告牌", "Street billboard"],
    [39, 25, "高层建筑", "High-rise tower"],
    [30, 62, "红色施工围栏", "Red construction barrier"],
    [85, 65, "露天餐位", "Outdoor seating"]
  ]},
  "hangzhou": {"frame": 4, "points": [
    [8, 21, "vivo招牌", "vivo sign"],
    [47, 47, "便利店", "Convenience store"],
    [71, 48, "美丽杭州广告牌", "Hangzhou billboard"],
    [84, 28, "老凤祥珠宝", "Lao Feng Xiang"]
  ]},
  "chengdu": {"frame": 4, "points": [
    [25, 45, "门前台阶", "Entrance steps"],
    [47, 12, "烧烤融合菜餐厅", "Grill restaurant"],
    [80, 14, "王府井停车场指示牌", "Wangfujing parking sign"]
  ]},
  "lijiang": {"frame": 3, "points": [
    [15, 46, "彩色织物店面", "Textile storefront"],
    [38, 59, "茗虫茶业", "Mingchong Tea"],
    [79, 60, "东巴猜字壁", "Dongba pictograph wall"]
  ]},
  "dubaimarina": {"frame": 1, "points": [
    [32, 17, "玻璃塔楼", "Glass tower"],
    [37, 40, "并道标志", "Merge sign"],
    [49, 78, "红砖步道", "Red paved walkway"],
    [77, 66, "步道护栏", "Walkway railing"]
  ]},
  "saopaulo": {"frame": 2, "points": [
    [24, 66, "左侧红色小径", "Left paved path"],
    [53, 66, "林荫步道", "Tree-lined path"],
    [70, 54, "路边停车区", "Roadside parking"]
  ]},
  "moscow": {"frame": 4, "points": [
    [29, 30, "停车线标牌", "Stop line sign"],
    [44, 12, "人行横道标志", "Crosswalk sign"],
    [86, 17, "蓝色指路牌", "Blue direction signs"]
  ]},
  "chicago": {"frame": 2, "points": [
    [38, 33, "高架桥", "Overpass"],
    [48, 76, "人行横道", "Crosswalk"],
    [85, 52, "停车让行标志", "Stop sign"]
  ]},
  "tarawa": {"frame": 3, "points": [
    [42, 45, "道路转弯处", "Road bend"],
    [74, 24, "棕榈林", "Palm grove"],
    [85, 40, "白色屋顶", "White roof"]
  ]},
  "tangier": {"frame": 3, "points": [
    [17, 54, "环岛绿地", "Traffic island lawn"],
    [48, 34, "蓝色玻璃楼", "Blue glass building"],
    [93, 32, "白色楼房", "White building"]
  ]},
  "kathmandu": {"frame": 3, "points": [
    [8, 16, "法式面包店", "French Bakery"],
    [62.5, 61, "街角商店", "Jay Kali Store"],
    [89, 25, "旅馆招牌", "Guest house sign"]
  ]},
  "london": {"frame": 3, "points": [
    [7, 35, "阿斯顿·马丁展厅", "Aston Martin showroom"],
    [31, 37, "拥堵收费指示牌", "Congestion charge sign"],
    [81, 39, "路口信号灯", "Traffic lights"],
    [67, 41, "街边绿地", "Roadside green"]
  ]},
  "buenosaires": {"frame": 4, "points": [
    [9, 39, "砖墙建筑", "Brick building"],
    [51, 64, "林荫人行道", "Shaded sidewalk"],
    [89, 46, "黄色告示牌", "Yellow notice"]
  ]},
  "sf": {"frame": 5, "points": [
    [14, 59, "街角商铺", "Corner shops"],
    [46, 80, "人行横道", "Crosswalk"],
    [74, 62, "红色街角楼", "Red corner building"],
    [78, 36, "路口信号灯", "Traffic lights"]
  ]},
  "christchurch": {"frame": 2, "points": [
    [21, 22, "草地滚球赛旗", "World Bowls banner"],
    [60, 59, "红色球形装饰", "Red sphere"],
    [74, 48, "河道地图", "River map"],
    [87, 44, "商铺导览牌", "Store directory"]
  ]},
  "dakar": {"frame": 3, "points": [
    [9.5, 14, "左侧窗户", "Left window"],
    [51, 27, "红色立柜", "Red cabinet"],
    [78, 49, "路边电线杆", "Utility pole"]
  ]},
  "bangkok": {"frame": 3, "points": [
    [12, 58, "绿色店招", "Green shop sign"],
    [65, 63.5, "红色遮阳篷", "Red canopy"],
    [89, 46, "蓝色店招", "Blue shop sign"]
  ]},
  "bengaluru": {"frame": 2, "points": [
    [34, 36, "行道树", "Roadside trees"],
    [80, 46, "玻璃幕墙高楼", "Glass high-rise"]
  ]},
  "rome": {"frame": 1, "points": [
    [29.5, 71, "起亚汽车展厅", "Kia Motors showroom"],
    [65, 49, "黄色街角楼", "Yellow corner building"],
    [21, 93, "人行横道", "Crosswalk"]
  ]},
  "lapaz": {"frame": 3, "points": [
    [15, 46, "临街商厦", "Commercial building"],
    [32, 74, "黄色路桩", "Yellow bollards"],
    [65.5, 58, "黄色雨篷商铺", "Yellow awning shop"]
  ]},
  "vancouver": {"frame": 5, "points": [
    [42, 8, "百老汇西街路牌", "W Broadway sign"],
    [61, 49, "蒂姆斯咖啡", "Tim Hortons"],
    [83, 49, "赛百味", "Subway"]
  ]},
  "melbourne": {"frame": 5, "points": [
    [15, 66, "临街店面", "Streetfront shop"],
    [30, 68, "路边商户招牌", "Business signs"],
    [78, 47, "C字招牌", "C sign"],
    [93, 67, "商铺入口", "Shop entrance"]
  ]},
  "capetown": {"frame": 4, "points": [
    [29, 44, "酒类商店", "Liquor store"],
    [41, 49, "左侧信号灯", "Left traffic light"],
    [87, 59, "靠左行驶标志", "Keep left sign"]
  ]},
  "singapore": {"frame": 3, "points": [
    [63, 12, "玻璃大楼", "Glass tower"],
    [31, 69, "绿色指路牌", "Green direction sign"],
    [78, 25, "垂直绿化墙", "Living wall"]
  ]},
  "ulanbator": {"frame": 3, "points": [
    [11, 33, "施工标牌", "Construction sign"],
    [76, 43, "远处楼群", "Distant buildings"],
    [58, 54, "金属围栏", "Metal fence"]
  ]},
  "stockholm": {"frame": 3, "points": [
    [25, 33, "粉色街角楼", "Pink corner building"],
    [56, 48, "拱门入口", "Arched entrance"],
    [82, 41, "铁艺围栏", "Iron railings"]
  ]},
  "bogota": {"frame": 5, "points": [
    [19, 44, "临街白墙", "White street wall"],
    [73, 65, "绿伞摊位", "Green umbrella stall"],
    [93, 25, "店铺招牌", "Shop sign"]
  ]},
  "centrohabana": {"frame": 1, "points": [
    [16, 42, "青色柱廊", "Turquoise colonnade"],
    [61, 49, "大楼入口", "Building entrance"],
    [84, 32, "蓝色建筑", "Blue building"]
  ]},
  "addisababa": {"frame": 3, "points": [
    [23, 50, "浅绿色建筑", "Pale green building"],
    [40, 53, "高架桥", "Overpass"],
    [77, 27, "黄色店招", "Yellow shop sign"]
  ]},
  "astana": {"frame": 3, "points": [
    [30, 52, "黄蓝色塔楼", "Yellow and blue tower"],
    [80, 42, "临街住宅楼", "Apartment building"],
    [90, 59, "家居展厅招牌", "Interiors showroom sign"]
  ]},
  "manila": {"frame": 4, "points": [
    [27, 26, "蓝色塔楼", "Blue tower"],
    [56, 46, "大楼广告牌", "Building billboard"],
    [92, 42, "本田汽车展厅", "Honda Cars showroom"]
  ]},
  "reykjavik": {"frame": 3, "points": [
    [12, 41.5, "Norðurál标牌", "Norðurál sign"],
    [23, 34, "冰岛旅行社", "Iceland Travel"],
    [84, 43, "白色建筑群", "White buildings"]
  ]},
  "guatemalacity": {"frame": 3, "points": [
    [19, 66, "壳牌加油站", "Shell station"],
    [25, 43, "高层建筑", "High-rise tower"],
    [74, 48, "第4区7号路路牌", "Vía 7, Zona 4"],
    [87, 57, "银行招牌", "Banco Inmobiliario"]
  ]},
  "accra": {"frame": 3, "points": [
    [34, 35, "建筑入口", "Building entrance"],
    [83, 38, "停车区", "Parking area"]
  ]},
  "varanasi": {"frame": 2, "points": [
    [21, 62, "河岸台阶", "Riverside steps"],
    [51, 39, "石砌建筑", "Stone building"],
    [77, 44, "粉色建筑", "Pink building"],
    [64, 71, "河边护栏", "Riverside railing"]
  ]},
  "austin": {"frame": 2, "points": [
    [35, 60, "独栋住宅", "Detached house"],
    [51, 69, "车库门", "Garage door"],
    [85, 69, "右侧住宅", "House on the right"]
  ]},
  "antananarivo": {"frame": 1, "points": [
    [32, 50, "蓝色大门", "Blue gate"],
    [54, 50, "院落入口", "Courtyard entrance"],
    [70, 25, "山坡住宅", "Hillside homes"]
  ]},
  "xiamen": {"frame": 3, "points": [
    [23.5, 32, "蓝色美学店招", "Blue salon sign"],
    [11.6, 27, "白底红字店招", "Red lettering on white"],
    [91, 28, "林记客家美食", "Lin Ji Hakka restaurant"]
  ]},
  "wuhan": {"frame": 3, "points": [
    [37, 48, "楼盘广告牌", "Property billboard"],
    [48.5, 34.5, "限速50标志", "Speed limit 50"],
    [75, 40, "工地安全提示牌", "Site safety sign"],
    [91, 54, "黄色路桩", "Yellow bollards"]
  ]},
  "xian": {"frame": 3, "points": [
    [25, 33, "有糖", "Candy Here"],
    [70, 17, "谢馥春", "Xie Fuchun"]
  ]},
  "macau": {"frame": 2, "points": [
    [10, 25, "咖啡馆", "Café"],
    [21, 45, "禁止左转标志", "No left turn"],
    [71, 67, "沿街商铺", "Streetfront shops"],
    [54, 76, "人行横道", "Crosswalk"]
  ]},
  "taipei": {"frame": 3, "points": [
    [22, 26, "奶茶店招", "Milk tea sign"],
    [75.5, 25, "水煎包", "Pan-fried buns"],
    [95, 44, "红灯笼店面", "Red lantern storefront"]
  ]},
  "taichung": {"frame": 2, "points": [
    [30, 40, "照相馆", "Photo studio"],
    [60, 63, "婚嫁用品店招", "Wedding supplies sign"],
    [77, 63, "铁板烧店", "Teppanyaki restaurant"]
  ]}
};
