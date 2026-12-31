// Original VLA instructions and normalized waypoints. See docs/navdata.md for frame IDs.
const imageIntents = [
  {
    "id": "spring",
    "featured": 2,
    "title": ["花树路口", "Spring junction"],
    "routes": [
      {
        "goal": ["左侧路边", "Left curb"],
        "instruction": ["向左前方走到路边。", "Move forward and bear left toward the left roadside."],
        "points": [[489, 911], [469, 858], [448, 811], [428, 758], [402, 708], [377, 650], [334, 619], [286, 589], [238, 561], [189, 547]]
      },
      {
        "goal": ["前方道路", "Ahead"],
        "instruction": ["沿着这条路一直向前走。", "Walk straight ahead along the road."],
        "points": [[495, 928], [500, 883], [498, 836], [494, 789], [491, 739], [492, 686], [486, 642], [483, 597], [483, 544], [473, 506]]
      },
      {
        "goal": ["右侧岔路", "Driveway"],
        "instruction": ["绕过花园一角，右转进入岔路。", "Turn right into the side driveway around the garden corner."],
        "points": [[517, 917], [534, 864], [555, 800], [581, 750], [619, 706], [658, 672], [706, 631], [764, 628], [816, 614], [880, 581]]
      }
    ]
  },
  {
    "id": "park",
    "featured": 0,
    "title": ["日落公园", "Sunset park"],
    "routes": [
      {
        "goal": ["石凳", "Bench"],
        "instruction": ["向左前方走，靠近路边的石凳。", "Veer left toward the stone bench beside the path."],
        "points": [[491, 936], [473, 889], [452, 847], [422, 800], [398, 767], [367, 725], [331, 678], [300, 636], [270, 592], [233, 564]]
      },
      {
        "goal": ["深色铺面", "Dark strip"],
        "instruction": ["沿步道稍向右转，走到深色铺面边缘。", "Curve slightly right along the paved walkway toward the dark textured border."],
        "points": [[503, 953], [505, 914], [508, 872], [514, 839], [522, 797], [527, 772], [536, 744], [541, 706], [550, 681], [575, 642]]
      },
      {
        "goal": ["广场", "Plaza"],
        "instruction": ["向右前方穿过步道，走向开阔的广场。", "Bear right across the path toward the open plaza ahead."],
        "points": [[522, 911], [533, 847], [559, 792], [583, 733], [619, 692], [650, 633], [692, 583], [745, 539], [783, 483], [830, 428]]
      }
    ]
  },
  {
    "id": "snow",
    "featured": 1,
    "title": ["雪中商街", "Snowy street"],
    "routes": [
      {
        "goal": ["左侧商铺", "Left shops"],
        "instruction": ["斜向左前方走，停在左侧商铺前。", "Walk diagonally forward-left to stop in front of the shops on the left."],
        "points": [[469, 942], [442, 900], [416, 864], [386, 833], [348, 808], [319, 772], [278, 753], [241, 731], [202, 708], [162, 686]]
      },
      {
        "goal": ["街道前方", "Ahead"],
        "instruction": ["沿积雪的街道直走一段后停下。", "Walk straight ahead along the snowy street and stop further down the road."],
        "points": [[498, 947], [494, 903], [491, 856], [486, 817], [483, 781], [473, 736], [472, 703], [467, 656], [470, 614], [467, 572]]
      },
      {
        "goal": ["右侧店门", "Right shop"],
        "instruction": ["沿雪地向右前方走到店门口。", "Veer right along the snowy street toward the storefront entrance on the right."],
        "points": [[522, 931], [553, 883], [594, 836], [630, 808], [670, 781], [717, 747], [764, 708], [800, 675], [828, 658], [828, 658]]
      }
    ]
  },
  {
    "id": "square",
    "featured": 0,
    "title": ["夜间广场", "Plaza at night"],
    "routes": [
      {
        "goal": ["斑马线", "Crossing"],
        "instruction": ["向左前方绕弯，停在斑马线前。", "Proceed forward-left in an arc and stop at the zebra crossing on the left."],
        "points": [[489, 908], [470, 836], [442, 778], [416, 722], [383, 667], [347, 619], [297, 578], [245, 536], [177, 514], [117, 494]]
      },
      {
        "goal": ["广场对面", "Across"],
        "instruction": ["直走，穿过开阔的广场。", "Walk straight ahead across the open plaza."],
        "points": [[492, 942], [492, 878], [492, 817], [492, 767], [488, 722], [486, 681], [491, 619], [489, 569], [492, 525], [494, 469]]
      },
      {
        "goal": ["弧形外墙", "Facade"],
        "instruction": ["稍向右转，沿建筑的弧形外墙走一段后停下。", "Gently veer toward the front-right, proceed along the curved facade of the building on the right, and stop."],
        "points": [[508, 917], [520, 858], [533, 811], [545, 772], [559, 722], [586, 664], [614, 622], [650, 575], [692, 531], [730, 489]]
      }
    ]
  },
  {
    "id": "stone",
    "featured": 2,
    "title": ["石板街", "Stone street"],
    "routes": [
      {
        "goal": ["左侧店铺", "Left shop"],
        "instruction": ["斜向左穿过街道，走上店铺前的人行道。", "Head diagonally left across the street onto the sidewalk in front of the store."],
        "points": [[469, 922], [438, 869], [406, 817], [369, 758], [330, 719], [286, 681], [239, 639], [192, 608], [145, 592], [102, 600]]
      },
      {
        "goal": ["街道中央", "Center"],
        "instruction": ["沿石板路中央直行，在前方停下。", "Go straight forward along the centre of the stone-paved street, and stop on the road surface ahead."],
        "points": [[503, 928], [506, 881], [506, 822], [500, 758], [498, 736], [502, 689], [502, 639], [502, 586], [498, 539], [494, 497]]
      },
      {
        "goal": ["右侧店铺", "Right shop"],
        "instruction": ["斜向右前方穿过石板路，走向右侧店铺前的人行道。", "Move diagonally forward-right across the cobblestones toward the sidewalk by the right storefront."],
        "points": [[519, 925], [541, 886], [562, 847], [588, 806], [611, 769], [642, 722], [664, 683], [689, 642], [717, 608], [747, 569]]
      }
    ]
  },
  {
    "id": "trees",
    "featured": 2,
    "title": ["林荫广场", "Tree-lined plaza"],
    "routes": [
      {
        "goal": ["长椅", "Bench"],
        "instruction": ["向左前方绕弯，停在长椅前。", "Move forward in an arc towards the front-left and stop in front of the bench on the left."],
        "points": [[473, 950], [444, 911], [425, 881], [395, 842], [362, 817], [330, 792], [297, 767], [253, 733], [211, 711], [172, 697]]
      },
      {
        "goal": ["空地", "Plaza"],
        "instruction": ["穿过铺装路面，停在广场空地上。", "Walk straight ahead across the paved area and stop in the open plaza."],
        "points": [[498, 953], [494, 917], [500, 889], [506, 861], [498, 839], [494, 803], [500, 775], [506, 747], [512, 719], [505, 689]]
      },
      {
        "goal": ["路桩", "Bollards"],
        "instruction": ["斜向右前方走到路边的隔离桩旁。", "Head diagonally forward to the right across the paved area toward the bollards at the roadside."],
        "points": [[527, 942], [550, 894], [573, 847], [594, 814], [617, 767], [652, 728], [677, 692], [706, 644], [736, 592], [764, 556]]
      }
    ]
  }
];
