// Ego motion segments are clipped to the displayed excerpt in seconds.
// English is the original result.ego description, Chinese is its translation.
// Drawn on 960 × 540 video frames. Times are seconds from the start of each clip.
// Each cubic curve goes from the shared origin through two controls to the goal.
// The first route sketches the filming direction. All others are proposed alternatives.
const egoScenes = [
  {
    "id": "station", "title": ["车站扶梯", "Escalator"], "seconds": 2.4, "origin": [474, 512],
    "cues": [
      {"start": 0, "end": 6.5, "zh": "拍摄者以正常步速穿过宽敞的地下车站通道，径直走向前方的自动扶梯。", "en": "The camera wearer walks forward at a normal pedestrian pace through a wide underground station corridor, following the straight path toward a set of escalators."},
      {"start": 6.5, "end": 7.5, "zh": "拍摄者放慢脚步，踏上上行扶梯，随梯级向上移动。", "en": "The camera wearer slows and steps onto the base of an upward escalator, transitioning from walking to being carried by the escalator."},
      {"start": 7.5, "end": 14, "zh": "拍摄者站在梯级上，随扶梯沿斜坡缓缓上升，前往上一层。", "en": "The camera wearer rides the escalator upward at a steady slow speed, staying on the moving steps and following the incline toward the upper level."}
    ],
    "routes": [
      {"goal": ["上行扶梯", "Escalator"], "curve": [460, 458, 394, 433, 393, 372], "instruction": ["跟着背包的行人，走到上行扶梯口。", "Follow the person with the backpack to the up escalator."]},
      {"goal": ["直梯", "Lift"], "curve": [379, 470, 191, 444, 148, 344], "instruction": ["向左绕过人群，在玻璃直梯前等候。", "Walk left around the crowd and wait by the glass elevator."]},
      {"goal": ["楼梯", "Stairs"], "curve": [559, 465, 698, 456, 703, 350], "instruction": ["从人群右侧绕过去，走到楼梯下方。", "Go around the crowd on the right to the foot of the stairs."]}
    ]
  },
  {
    "id": "blossoms", "title": ["樱花小径", "Blossoms"], "seconds": 0.3, "origin": [478, 512],
    "cues": [
      {"start": 0, "end": 4.5, "zh": "拍摄者沿着宽阔的碎石路缓步前行，经过许多行人。路旁是樱花树和长满青苔的石墙。", "en": "The camera wearer walks forward at a slow, steady pace along a wide gravel path lined with cherry trees and a mossy stone wall, passing many pedestrians."},
      {"start": 4.5, "end": 7.5, "zh": "拍摄者向右转约 90°，视线从笔直的小路转向一座大型木建筑和远处的红塔。", "en": "The camera wearer turns right about 90 degrees, leaving the straight path and facing a large wooden building and a red pagoda in the distance."},
      {"start": 7.5, "end": 14, "zh": "拍摄者朝红塔缓步前行，木建筑在左侧，樱花树在右侧。", "en": "The camera wearer walks forward slowly toward the red pagoda, with the wooden building on the left and cherry trees on the right."}
    ],
    "routes": [
      {"goal": ["小径", "Path"], "curve": [466, 467, 426, 414, 440, 366], "instruction": ["沿小径向前走，经过右侧的樱花树。", "Follow the path past the cherry trees on the right."]},
      {"goal": ["樱花树", "Blossoms"], "curve": [568, 476, 647, 482, 692, 431], "instruction": ["往右走，在樱花树下停下。", "Bear right and stop under the cherry blossoms."]}
    ]
  },
  {
    "id": "campus", "title": ["林荫路口", "Crossing"], "seconds": 6, "origin": [484, 512],
    "cues": [
      {"start": 0, "end": 14, "zh": "拍摄者沿笔直的小路匀速步行，经过行人，逐渐靠近一片更开阔的铺装路面。前方有树木和停放的汽车。", "en": "The ego continues forward at a steady walking pace along the straight lane, passing pedestrians and approaching a more open paved area with parked cars and trees."}
    ],
    "routes": [
      {"goal": ["路口", "Junction"], "curve": [486, 453, 486, 394, 489, 359], "instruction": ["沿林荫道直走，到前方路口。", "Go straight through the trees to the junction."]},
      {"goal": ["台阶", "Steps"], "curve": [409, 464, 254, 475, 203, 410], "instruction": ["向左转，在楼前的台阶旁停下。", "Turn left and stop by the steps outside the building."]},
      {"goal": ["长椅", "Bench"], "curve": [588, 466, 710, 472, 789, 424], "instruction": ["靠右走，停在长椅旁。", "Keep right and stop beside the bench."]}
    ]
  },
  {
    "id": "forest", "title": ["林间骑行", "Forest trail"], "seconds": 1.9, "origin": [471, 295],
    "cues": [
      {"start": 0, "end": 1.0, "zh": "骑行者沿近乎笔直的林道匀速前进，轻微调整车把方向。", "en": "The rider maintains a steady pace on the trail, which remains mostly straight with small steering corrections."},
      {"start": 1.0, "end": 3.5, "zh": "骑行者保持车速，逐渐靠近前方的左弯。", "en": "The rider keeps moving forward, approaching a left-hand bend while maintaining trail speed."},
      {"start": 3.5, "end": 6.0, "zh": "骑行者顺着弯道向左转约 90°，车把短暂向左倾斜，随后回正。", "en": "The rider turns left about 90 degrees around a bend, briefly leaning the handlebars left and then straightening out."},
      {"start": 6.0, "end": 8.5, "zh": "骑行者沿狭窄的林间小径匀速向前骑行。", "en": "The rider moves forward at a steady speed along the singletrack, with the trail continuing through the forest."},
      {"start": 8.5, "end": 12.5, "zh": "小径笔直地穿过树林，骑行者继续向前。", "en": "The rider continues forward, following the trail as it runs straight through the trees."},
      {"start": 12.5, "end": 14, "zh": "骑行者顺着林道向右转约 90°。", "en": "The rider turns right about 90 degrees around a bend, following the trail as it curves right through the forest."}
    ],
    "routes": [
      {"goal": ["林道", "Trail"], "curve": [461, 253, 486, 215, 504, 179], "instruction": ["沿土路直行，进入前方的树林。", "Ride straight along the dirt track into the woods."]},
      {"goal": ["右侧岔口", "Right fork"], "curve": [545, 255, 627, 252, 759, 263], "instruction": ["向右转，骑到林道旁的岔口。", "Veer right toward the side trail."]}
    ]
  },
  {
    "id": "riverside", "title": ["滨水骑行", "Waterfront"], "seconds": 8.9, "origin": [409, 505],
    "cues": [
      {"start": 0, "end": 14, "zh": "骑行者沿铺装的滨水小径匀速前行，左侧是树木，右侧是水面。沿途顺着缓弯经过行人、骑行者和长椅，没有停车或急转弯。", "en": "The ego moves forward at a steady, moderate cycling pace along a paved waterfront path, with trees on the left and water on the right. It follows gentle bends in the trail and passes pedestrians, cyclists, and benches without stopping or making a sharp turn."}
    ],
    "routes": [
      {"goal": ["前方弯道", "Bend"], "curve": [370, 465, 343, 437, 358, 399], "instruction": ["沿骑行道向前，跟着前车靠近左弯。", "Follow the cyclist along the bike path toward the left bend."]},
      {"goal": ["步道入口", "Footpath"], "curve": [506, 473, 548, 458, 654, 449], "instruction": ["靠右停在水边步道的入口。", "Pull over on the right by the entrance to the waterfront path."]}
    ]
  },
  {
    "id": "pier", "title": ["栈桥骑行", "Pier"], "seconds": 0.5, "origin": [470, 519],
    "cues": [
      {"start": 0, "end": 14, "zh": "拍摄者沿水边的栈桥匀速前行，经过一处小亭后，跟着前方的骑行者直行。途中只略微左右调整，避开行人、渔具和一排移动厕所，没有停下或转向。", "en": "The ego moves forward at a steady, moderate pace along a waterfront pier, initially passing a small kiosk and then continuing straight on the boardwalk. It follows a cyclist ahead and makes only minor lateral adjustments to avoid pedestrians, fishing gear, and a row of portable toilets, without stopping or changing direction."}
    ],
    "routes": [
      {"goal": ["前方车道", "Ahead"], "curve": [484, 486, 498, 453, 516, 431], "instruction": ["沿栈桥向前骑，与前车保持距离。", "Ride along the pier and keep your distance from the cyclist ahead."]},
      {"goal": ["左侧栏杆", "Railing"], "curve": [399, 488, 273, 507, 196, 473], "instruction": ["靠左停在栏杆旁，留出桥面中央的通道。", "Stop by the left railing and keep the center of the pier clear."]}
    ]
  },
  {
    "id": "night", "title": ["夜街步行", "Night walk"], "seconds": 14.5, "origin": [506, 516],
    "cues": [
      {"start": 0.0, "end": 14.5, "zh": "夜晚，拍摄者沿拥挤的人行道以正常步速直行，穿过人群。左侧是道路和栏杆，右侧是灯火通明的店铺。", "en": "The camera wearer walks forward at a normal pedestrian pace along a crowded sidewalk at night, with a road and railing on the left and brightly lit shops on the right. The path remains straight as the ego moves through the dense crowd."},
      {"start": 14.5, "end": 18.0, "zh": "拍摄者保持步速，缓缓向右转约 90°，离开主街人行道，走进店铺之间的窄巷。", "en": "The ego turns right about 90 degrees, leaving the main sidewalk and entering a narrow alley-like passage between shops. The turn is slow and the pace remains a steady walk."},
      {"start": 18.0, "end": 22.5, "zh": "拍摄者沿窄巷以正常步速直行，经过行人和店面。右侧是商铺，左侧是自动售货机。", "en": "The camera wearer continues forward at a normal walking pace through the narrow street, passing pedestrians and storefronts. The route stays straight, with shops on the right and vending machines on the left."},
      {"start": 22.5, "end": 24.5, "zh": "拍摄者面向灯光明亮的餐馆门面，逐渐放慢脚步，几乎停下。画面有几秒基本静止，朝向没有明显变化。", "en": "The ego slows to a near stop while facing a brightly lit restaurant storefront, with the view mostly stationary for a couple of seconds. The travel direction does not change noticeably."},
      {"start": 24.5, "end": 26.5, "zh": "拍摄者在餐馆招牌前停留约两秒，行人从面前经过。", "en": "The camera wearer stops for about two seconds in front of the restaurant signage, remaining nearly stationary while pedestrians pass by."},
      {"start": 26.5, "end": 28.5, "zh": "拍摄者重新迈步，经过餐馆，走入更窄的街道。步速适中，视线从店面转向前方的小巷。", "en": "The ego resumes walking forward, passing the restaurant storefront and moving into a narrower street. The pace is moderate, with the view shifting from the shop front to the lane ahead."},
      {"start": 28.5, "end": 33.0, "zh": "拍摄者沿窄巷以正常步速直行，经过行人和自动售货机。右侧仍是商铺，小巷向前延伸。", "en": "The camera wearer continues forward at a normal walking pace along the narrow street, passing pedestrians and vending machines. The route remains straight, with shops on the right and the lane ahead."}
    ],
    "routes": [
      {"goal": ["便利店", "Store"], "curve": [501, 458, 538, 415, 613, 387], "instruction": ["沿人行道走到右侧的便利店门口。", "Follow the sidewalk to the convenience store on the right."]},
      {"goal": ["斑马线", "Crosswalk"], "curve": [413, 515, 282, 514, 272, 462], "instruction": ["从绿柱左侧绕过去，在斑马线前等候。", "Pass to the left of the green pole and wait at the crosswalk."]}
    ]
  }
];
