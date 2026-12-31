// Playback time is in the exported videos' seconds, regardless of the speed shown in each view.
(() => {
  'use strict';
  const clips = {
    'barley-water': {
      instruction: ['帮我拿瓶薏米水。', 'Get me a bottle of Job’s tears water.'],
      steps: [
        [0, '转身查看周围', 'Scan the office',
          '机器人转身查看白色柜体，发现是分类垃圾桶。', 'The robot turns to inspect the white cabinets. They turn out to be recycling bins.'],
        [9, '沿工位旁的通道前进', 'Follow the aisle',
          '白墙和工位之间有一条通道，尽头是玻璃门。', 'The aisle between the desks and the white wall leads to a glass door.'],
        [38, '靠近玻璃门', 'Approach the door',
          '隔着玻璃可以看到亮灯的饮料柜，机器人从敞开的门口进入。', 'A lit drinks fridge is visible through the glass. The robot heads through the open door.'],
        [66, '靠近三联饮料柜', 'Inspect the fridges',
          '休息区左侧有三扇柜门，机器人靠近中间一扇。', 'The robot approaches the middle of three fridge doors on the left.'],
        [85, '找到最下层的薏米水', 'Locate the bottles',
          '镜头靠近最下层，画面中可见两瓶白色瓶身的薏米水。', 'The close-up shows two white bottles of the requested drink on the bottom shelf.'],
      ],
    },
    meeting: {
      instruction: ['今天有 8 个访客过来，帮我找个会议室。', 'Eight guests are coming today. Find me a meeting room.'],
      steps: [
        [0, '沿走廊寻找', 'Search the corridor',
          '第一处玻璃隔间里是分散的小桌，机器人沿走廊继续寻找。', 'The first glass partition reveals scattered small tables. The robot continues down the corridor.'],
        [26, '进门看座位', 'Check the seating',
          '门柱挡住部分座位，机器人进入室内查看会议桌。', 'A doorpost blocks some seats, so the robot moves inside for a clearer view.'],
        [34, '座位不足，继续找', 'Too few seats',
          '桌边可见四把椅子，机器人转身离开，继续找能坐下八人的房间。', 'Four chairs are visible. The robot turns back to look for a room that seats eight.'],
        [55, '查看 17-12', 'Check room 17-12',
          '机器人穿过门口，查看长桌两端的座位，再回到接待区。', 'It enters to check both ends of the table, then returns to reception.'],
        [80, '沿接待台背后继续寻找', 'Look behind reception',
          '通道右侧出现一间有成排橙色座椅的会议室，机器人靠近门口核对。', 'The robot approaches a room on the right with rows of orange chairs to check the seating.'],
      ],
    },
    'snack-delivery': {
      instruction: ['帮我去零食间拿点零食送到 1710 会议室门口。', 'Pick up some snacks and take them to the door of meeting room 1710.'],
      steps: [
        [0, '寻找零食间', 'Find the snack room',
          '透过玻璃可以看到冷柜和置物架，机器人从两扇门之间进入。', 'The robot spots fridges and shelves through the glass and enters between the doors.'],
        [12, '靠近零食架', 'Approach the snacks',
          '零食架在冷柜旁，架上摆着袋装食品。', 'Bags of snacks sit on shelves beside the fridge.'],
        [18, '转向出口', 'Turn back toward the door',
          '机器人在架旁转身，从玻璃门回到走廊。', 'The robot turns beside the shelves and heads back through the glass doors.'],
        [30, '沿长廊核对门牌', 'Check the room numbers',
          '右侧走廊有多个房间，机器人沿玻璃隔墙驶向接待区。', 'The robot follows the glass partitions toward reception, passing several rooms.'],
        [54, '抵达会议室门口', 'Reach the meeting room',
          '靠近门边的标牌，画面中可以读到房间号 17-10。', 'As the robot approaches, the sign beside the door comes into view. It reads 17-10.'],
      ],
    },
    restroom: {
      instruction: ['带我去厕所。', 'Show me the way to the restroom.'],
      steps: [
        [0, '寻找指示牌', 'Look for signs',
          '沿玻璃店面前进，到立柱旁的交叉口观察。', 'The robot follows the glass storefronts to a junction beside a column.'],
        [20, '跟随左箭头', 'Follow the left arrow',
          '墙上的卫生间标志指向左侧，机器人沿有顶通道前进。', 'The restroom sign points left along a covered walkway.'],
        [36, '转入窄廊', 'Enter the passage',
          '消防栓旁有一条窄廊，机器人沿走廊查看两侧入口。', 'The robot turns beside a fire hydrant and checks the openings along the passage.'],
        [46, '停在入口外', 'Stop at the entrance',
          '左侧亮灯的门口出现洗手台和卫生间标识。', 'A sink and restroom sign come into view at the lit entrance on the left.'],
      ],
    },
    'burger-photo': {
      instruction: ['找一个合适距离的机位，帮我和那个拿着汉堡的公仔合照一张。', 'Find a good spot to take a photo of me with the mascot holding a burger.'],
      steps: [
        [0, '寻找公仔', 'Find the mascot',
          '机器人靠近玻璃店面前的绿色公仔，查看它手里的物品。', 'The robot approaches the green mascot to check what it is holding.'],
        [17, '确认汉堡', 'Check the burger',
          '近处可以看清公仔举着汉堡，但画面容不下整个公仔。', 'The burger is visible up close, but the whole mascot does not fit in the frame.'],
        [28, '拉开拍摄距离', 'Move farther back',
          '机器人移向庭院排水沟旁，调整与公仔的距离。', 'Moving toward the courtyard drain leaves more space around the mascot.'],
        [39, '调整取景方向', 'Change the angle',
          '转身后对照不同视角，再斜向移动，让底座也进入画面。', 'The robot turns and moves diagonally to include the base in the frame.'],
        [53, '人物与公仔同框', 'Frame the pair',
          '最后的画面中，人物站在公仔旁，汉堡和底座都清晰可见。', 'The final view includes the person, the mascot, the burger and the base.'],
      ],
    },
    'coffee-meal': {
      previewInstruction: ['先带我去星巴克取咖啡，再去麦当劳，在门口等我。', 'Take me to Starbucks for coffee, then to McDonald’s. Wait outside.'],
      instruction: ['你带我去星巴克门口拿杯咖啡，然后再带我去麦当劳吃饭。你在门口等着就可以，不用进去。', 'Take me to Starbucks to pick up a coffee, then to McDonald’s for a meal. Wait outside.'],
      steps: [
        [0, '先找星巴克', 'Start with Starbucks',
          '右侧已能看到麦当劳的金色标志，但指令要求先去星巴克。', 'The golden arches are visible on the right, but the first stop is Starbucks.'],
        [25, '沿玻璃栏杆前进', 'Follow the railing',
          '栏杆后出现星巴克招牌，机器人沿步道寻找通往店门的平台。', 'The Starbucks sign appears beyond the glass railing. The robot looks for a path to the door.'],
        [62, '抵达第一站', 'Reach the first stop',
          '机器人沿平台靠近星巴克招牌下的玻璃门。', 'The robot follows the terrace to the glass door beneath the Starbucks sign.'],
        [87, '原路返回', 'Retrace the route',
          '沿店外步道返回台阶，回到麦当劳一侧的栏杆旁。', 'It returns along the storefront and descends to the walkway by McDonald’s.'],
        [112, '在第二站门外等待', 'Wait outside the second stop',
          '薯条图案和金色标志再次出现，机器人停在玻璃门外。', 'The fries graphic and golden arches come back into view. The robot stops outside the door.'],
      ],
    },
    clinic: {
      instruction: ['参考平面图，寻找宁和堂中医。', 'Use the floor plan to find Ninghetang Chinese Medicine Clinic.'],
      steps: [
        [0, '对照平面图', 'Read the floor plan',
          '平面图标出目标店面，机器人先靠近宽楼梯右侧的通道。', 'The plan marks the clinic. The robot heads to the right of the broad staircase.'],
        [28, '穿过健身房旁的灰门', 'Pass the gym',
          '健身房旁有一扇敞开的灰门，门后是一条长廊。', 'An open gray door beside the gym leads into a long corridor.'],
        [37, '沿长廊查找店名', 'Check storefronts',
          '从健身房方向过来，目标在左侧，机器人逐一查看沿途招牌。', 'Approaching from the gym, the robot checks the signs along the left side.'],
        [75, '绕过遮挡', 'See around the corner',
          '发布厅的墙挡住了后面的店面，机器人继续前进到墙角。', 'A wall by the event hall hides the next storefront. The robot advances to the corner.'],
        [84, '核对宁和堂门头', 'Confirm the clinic',
          '越过墙角后，玻璃门上方出现「宁和堂中医」的招牌。', 'Beyond the corner, the Ninghetang sign is visible above the glass entrance.'],
      ],
    },
    gym: {
      instruction: ['参照平面图，导航到 ALLAGYM 健身馆门口。', 'Use the floor plan to reach the entrance of ALLAGYM.'],
      steps: [
        [0, '查看大厅入口', 'Check the first entrance',
          '大厅前方有一处铺着红色地垫的双门，机器人先靠近查看。', 'The robot approaches a pair of doors with a red mat in the lobby.'],
        [17, '排除相似入口', 'Rule out the wrong door',
          '近处看清这里是共享空间，机器人转往饮料柜旁的通道。', 'The doors lead to a coworking space. The robot turns toward the passage by the drinks fridge.'],
        [34, '沿玻璃店面前进', 'Follow the corridor',
          '平面图显示健身馆在扶梯附近，机器人沿长廊继续寻找。', 'The plan puts the gym near an escalator. The robot continues down the corridor.'],
        [59, '核对扶梯和自助机', 'Match two landmarks',
          '扶梯旁出现发光的自助机，再往前可以看到紫红色招牌。', 'A lit kiosk stands beside the escalator, with a purple sign just beyond it.'],
        [76, '找到健身馆正门', 'Reach the gym doors',
          '机器人停在 ALLAGYM 招牌下、铺着绿色地垫的双门前。', 'The robot stops at the double doors with a green mat under the ALLAGYM sign.'],
      ],
    },
    parking: {
      instruction: ['帮我找到停在 034 车位的理想汽车。', 'Find the Li Auto vehicle parked in space 034.'],
      steps: [
        [0, '查看地面编号', 'Read the space numbers',
          '从白色 SUV 旁开始，地面标着 096 和 097。', 'The first markings near the white SUV read 096 and 097.'],
        [19, '转过绿墙', 'Round the green wall',
          '绿柱旁的车位号是 080，机器人绕到墙后查看下一排。', 'Space 080 is beside a green pillar. The robot rounds the wall to check the next row.'],
        [39, '沿车道查看相邻车位', 'Check the next row',
          '经过白车和红车之间的车道，继续核对地面上的编号。', 'The robot moves between the white and red cars, checking the markings along the aisle.'],
        [52, '从 035 找到相邻车位', 'Look beside space 035',
          '035 旁边是 036，编号越来越大。机器人绕到墙角另一侧。', 'Space 036 is next to 035. The robot moves past the corner to check the other side.'],
        [60, '核对车位和车辆', 'Confirm the car',
          '墙角后露出 034 号车位和停在其中的黑色理想汽车。', 'The corner clears to reveal a black Li Auto vehicle in space 034.'],
      ],
    },
    'massage-chairs': {
      instruction: ['参照平面图，前往图上旅行社旁边的按摩椅。', 'Use the floor plan to find the massage chairs next to the travel agency.'],
      steps: [
        [0, '对照小火车轨道', 'Locate the train tracks',
          '小火车轨道就在旁边，平面图标出了旅行社和按摩椅。', 'The train tracks are in view. The plan marks the agency and the chairs.'],
        [7, '经过茶饮店', 'Pass the tea shop',
          '机器人驶向茶饮店与棕色立柱之间的通道。', 'The robot takes the passage between the tea shop and a brown column.'],
        [13, '沿餐饮区外侧前进', 'Follow the dining area',
          '左侧是餐饮外摆区，机器人沿座位外侧前进，经过右侧的轨道。', 'The robot follows the outside edge of the dining area with the tracks on its right.'],
        [52, '靠近大厅内侧', 'Approach the chairs',
          '大厅内侧出现两把白色外壳的座椅，机器人靠近查看。', 'Two white-backed chairs appear across the hall. The robot moves closer for a look.'],
        [61, '抵达按摩椅前', 'Reach the massage chairs',
          '旅行社旁并排摆放着两把按摩椅，机器人停在座椅前。', 'The robot stops in front of two massage chairs beside the travel agency.'],
      ],
    },
    'object-search': {
      instruction: ['按名称和外观寻找指定物品。', 'Find objects by name, color or shape in different settings.'],
      cues: [
        { at: 0, zh: ['顺丰快递三轮车', '蓝色共享单车', '绿色圆凳', '垃圾桶'], en: ['SF Express tricycle', 'Blue shared bike', 'Green stool', 'Trash bin'] },
        { at: 289 / 30, zh: ['丰巢快递柜', '美团外卖柜', '饮水机', '共享充电宝'], en: ['Hive Box lockers', 'Meituan lockers', 'Water dispenser', 'Power bank rental'] },
      ],
      steps: [
        [0, '街边与大厅', 'Street and lobby',
          '四路画面分别寻找顺丰三轮车、蓝色单车、绿色圆凳和垃圾桶。', 'The four targets are a delivery tricycle, a blue bike, a green stool and a bin.'],
        [8, '分辨颜色', 'Distinguish colors',
          '看左下角，机器人经过红色圆凳，靠近绿色圆凳。', 'At bottom left, the robot passes a red stool and approaches the green one.'],
        [10, '寻找服务设施', 'Four new targets',
          '上方寻找快递柜和外卖柜，下方寻找饮水机和共享充电宝。', 'The top views show two locker searches. Below, the robots look for a water dispenser and a power bank station.'],
        [31, '接近取件柜', 'Approach the lockers',
          '左上是绿色快递柜，右上是沿墙排列的外卖柜。', 'Compare the green parcel lockers on the left with the food pickup lockers on the right.'],
      ],
    },
    'image-object': {
      instruction: ['找到参考图中的同一物体。', 'Find the same object shown in each reference photo.'],
      cues: [
        { at: 0, reference: true, zh: ['走廊尽头的物体', '红色座椅', '彩色雕塑'], en: ['Object in the hall', 'Red seat', 'Sculpture'] },
      ],
      steps: [
        [0, '查看参考图', 'Read the reference photos',
          '每路画面左上角都有一张参考图，红框标出了目标物体。', 'Match each view to its inset photo. A red box marks the target.'],
        [5, '从不同角度接近', 'Approach from a new angle',
          '下方画面中，机器人沿黄色步道绕过立柱，转向砖墙。', 'In the lower view, the robot follows the yellow path past a column toward the brick wall.'],
        [10, '对照目标外观', 'Compare the targets',
          '对照右上方的红色座椅和下方的彩色雕塑。', 'Compare the red seat at top right and the colorful sculpture below with their photos.'],
      ],
    },
    'place-search': {
      instruction: ['按房间号、店名或设施名称找地点。', 'Find a destination by room number, store name or type of facility.'],
      cues: [
        { at: 0, zh: ['19-02 会议室', '19-10 会议室', '21-09 会议室', '3 栋 B 座'], en: ['Room 19-02', 'Room 19-10', 'Room 21-09', 'Building 3, Tower B'] },
        { at: 716 / 30, title: ['寻找店铺', 'Store search'] },
        { at: 776 / 30, zh: ['星巴克', '瑞幸咖啡', '麦当劳', '大家乐'], en: ['Starbucks', 'Luckin Coffee', 'McDonald’s', 'Café de Coral'] },
        { at: 39.2, title: ['公共设施', 'Public facilities'] },
        { at: 41.2, zh: ['电梯厅', '茶水间', '卫生间', '石鼓地铁站 C 口'], en: ['Elevator lobby', 'Break room', 'Restroom', 'Shigu Station, Exit C'] },
      ],
      steps: [
        [0, '按编号找房间', 'Search by room number',
          '三路画面寻找不同编号的会议室，右下角寻找 3 栋 B 座。', 'Three views follow searches for numbered meeting rooms. The fourth looks for Tower B of Building 3.'],
        [26, '按店名找门店', 'Search by store name',
          '四路画面分别寻找星巴克、瑞幸、麦当劳和大家乐。', 'The four destinations are Starbucks, Luckin Coffee, McDonald’s and Café de Coral.'],
        [42, '按用途找设施', 'Search by function',
          '这次的目标是电梯、茶水间、卫生间和地铁站入口。', 'The targets change to an elevator, a break room, a restroom and a metro entrance.'],
        [55, '定位具体入口', 'Check the entrance',
          '右下画面的目标是石鼓地铁站 C 口，入口处可以看到字母 C。', 'The bottom-right view shows the letter C at the requested entrance to Shigu Station.'],
      ],
    },
    'image-place': {
      heading: 'Image-guided place search',
      instruction: ['找到照片中的工位或店铺。', 'Find the area or storefront shown in the reference photo.'],
      cues: [
        { at: 0, reference: true, zh: Array(4).fill('找到图中工位'), en: Array(4).fill('Find this desk') },
        { at: 265 / 30, title: ['室外找店', 'Outdoor store search'] },
        { at: 325 / 30, reference: true, zh: Array(4).fill('找到图中店铺'), en: Array(4).fill('Find this store') },
        { at: 1088 / 30, reference: true, zh: Array(3).fill('找到图中店铺'), en: Array(3).fill('Find this store') },
      ],
      steps: [
        [0, '对照工位布局', 'Match office desks',
          '对比参考图和当前视野里的桌椅、显示器和绿植。', 'Compare the desks, monitors and plants with those in each reference photo.'],
        [11, '沿街寻找店铺', 'Search along the street',
          '机器人沿街移动，从不同角度接近照片里的店面。', 'The robots approach the pictured storefronts from different positions along the street.'],
        [37, '进入室内商业区', 'Search inside a mall',
          '三路画面中，机器人分别沿商场通道接近参考图中的店面。', 'All three views follow the robots through the mall toward the pictured storefronts.'],
        [62, '对照店铺周边', 'Check the surroundings',
          '参考图中的楼梯、门面和绿植也出现在实拍画面里。', 'Look for the stairs, storefronts and plants that also appear in the photos.'],
      ],
    },
    'person-following': {
      cues: [
        { at: 0 },
        { at: 1280 / 30, note: 'Stays with the target through sharp turns' },
        { at: 1440 / 30 },
        { at: 2870 / 30, note: 'Follows the target through bollards' },
        { at: 3075 / 30 },
        { at: 4400 / 30, note: 'Tracks the target despite similar clothing' },
        { at: 4590 / 30 },
        { at: 5525 / 30, note: 'Steers around pedestrians and keeps following' },
        { at: 5670 / 30 },
      ],
      instruction: ['跟随穿棕色上衣、白色裤子的行人。', 'Follow the person in a brown top and white pants.'],
      steps: [
        [0, '沿步道跟随', 'Follow along the path',
          '行人走向橙色连廊，机器人跟在身后。', 'The robot follows the walker toward the orange footbridge.'],
        [49, '在岔路口转向', 'Turn at the junction',
          '行人向右转，机器人随后转入同一条小路。', 'The walker turns right and the robot takes the same path.'],
        [99, '穿过路桩', 'Pass between bollards',
          '行人穿过两根路桩，机器人从中间的空隙跟上。', 'The robot follows through the gap between two bollards.'],
        [149, '分辨穿着相似的行人', 'Stay with the same person',
          '另一位穿浅色裤子的行人出现，机器人继续跟随原来的目标。', 'Another walker in light pants appears. The robot stays with the original person.'],
        [181, '避开迎面来人', 'Pass oncoming pedestrians',
          '通道一侧停满车辆，机器人绕开来人后继续跟随。', 'With scooters lining one side, the robot steers around pedestrians and keeps following.'],
      ],
    },
    'route-navigation': {
      cues: [
        { at: 0 },
        { at: 860 / 30, note: 'Keeps right to leave room for a stroller' },
        { at: 1020 / 30 },
        { at: 2345 / 30, note: 'Waits on red, moves on green' },
        { at: 2535 / 30 },
        { at: 2570 / 30, note: 'Crosses within the marked crosswalk' },
        { at: 2775 / 30 },
        { at: 2825 / 30, note: 'Follows the route left to the next crosswalk' },
        { at: 3030 / 30 },
        { at: 3200 / 30, note: 'Passes between bollards onto the sidewalk' },
        { at: 3360 / 30 },
      ],
      instruction: ['跟随导航行驶。', 'Follow the navigation directions.'],
      steps: [
        [0, '沿人行道前进', 'Follow the sidewalk',
          '机器人沿树丛和停放的电动车之间的通道直行。', 'The robot follows the path between the greenery and parked scooters.'],
        [80, '停在红灯前', 'Wait for green',
          '看斑马线对面的信号灯。红灯还亮着，机器人在路桩前等候。', 'The light across the street is red. The robot waits behind the bollards.'],
        [83, '穿过第一个路口', 'Cross on green',
          '绿灯亮起，机器人从两根路桩之间驶上斑马线。', 'The light turns green. The robot moves between two bollards onto the crosswalk.'],
        [96, '左转继续过街', 'Turn left to cross again',
          '到达街角后，机器人左转，对准下一条斑马线。', 'At the corner, the robot turns left to line up with the next crosswalk.'],
        [108, '回到人行道', 'Rejoin the sidewalk',
          '穿过第二个路口，机器人从路桩之间驶回人行道。', 'After the second crossing, the robot passes between the bollards and continues along the sidewalk.'],
      ],
    },
    'ar-navigation': {
      instruction: ['根据导航图中的箭头行驶。', 'Follow the arrows in the navigation images.'],
      steps: [
        [0, '查看箭头方向', 'Read the arrow',
          '对照参考图里的箭头，观察机器人在实景中选择的方向。', 'Compare the arrow in the reference image with the path the robot takes.'],
        [5.2, '沿墙转弯', 'Turn beside the wall',
          '机器人沿窄路前进，在墙边改变方向。', 'The robot follows a narrow path and changes direction beside the wall.'],
        [13.3, '沿街边通道直行', 'Continue along the street',
          '画面切到街边，机器人沿停放的电动车和栏杆之间前进。', 'In the street scene, the robot travels between parked scooters and a railing.'],
        [19.7, '在斑马线处转向', 'Turn at the crosswalk',
          '到达路口后，机器人沿箭头指示向左转。', 'At the crossing, the robot turns left in the direction of the arrow.'],
      ],
    },
    'delivery-route': {
      cues: [
        { at: 0, leg: '01', inset: 'map', stage: ['前往奈雪取餐', 'Head to Naisnow for pickup.'] },
        { at: 57.1, leg: '01', inset: 'photo', stage: ['按照片找到店面', 'Match the storefront to the photo.'] },
        { at: 66.5, waiting: ['等待取餐', 'Waiting for pickup'] },
        { at: 2084 / 30, leg: '02', inset: 'map', stage: ['前往 GIMO 小食堂', 'Head to GIMO Kitchen.'] },
        { at: 4283 / 30, leg: '02', stage: ['找到 GIMO 小食堂', 'Find GIMO Kitchen.'] },
        { at: 149, waiting: ['交付外卖，等待装载文件', 'Delivering the order and collecting the document'] },
        { at: 4568 / 30, leg: '03', inset: 'map', stage: ['前往乐普大厦东塔', 'Head to Lepu East Tower.'] },
        { at: 195.2, leg: '03', inset: 'photo', stage: ['找到照片中的本田轿车', 'Find the Honda in the photo.'] },
      ],
      previewInstruction: ['把奈雪的餐送到小食堂，再把文件送到照片里的车旁。', 'Deliver the meal, then take the document to the car in the photo.'],
      instruction: ['去奈雪取餐，送到 GIMO 小食堂，再把文件送到乐普大厦东塔外照片中的本田轿车旁。', 'Pick up the order at Naisnow in Chuangzhi Yuncheng Phase 2 and deliver it to GIMO Kitchen. Then take a document from GIMO Kitchen to the Honda in the photo outside Lepu East Tower.'],
      steps: [
        [0, '前往奈雪', 'Head to Naisnow',
          '机器人沿街过路口，再对照店面照片找到绿色招牌。', 'The robot crosses the street and matches the green sign to the storefront photo.'],
        [64, '带上餐袋', 'Leave with the order',
          '机器人在店门口等候。再次出发时，车筐里多了一个绿色餐袋。', 'The robot waits outside the shop. When it sets off again, a green bag is in its basket.'],
        [144, '到小食堂交接', 'Stop at GIMO Kitchen',
          '右侧出现 GIMO 招牌。机器人在门前停下，等待交餐和装载文件。', 'The GIMO sign appears on the right. The robot stops for the handoff and waits for a document.'],
        [153, '接着送文件', 'Continue with the document',
          '车筐里的餐袋换成了文件，左上角的地图切到第三段路线。', 'A document replaces the green bag. The map at the top left now shows the third leg.'],
        [195, '按照片找车', 'Match the car',
          '路线图换成车辆照片，机器人靠近路边的本田轿车。', 'A photo replaces the map as the robot approaches the parked Honda.'],
      ],
    },
    'delivery-indoor': {
      cues: [
        { at: 0, inset: 'map', stage: ['前往乐普大厦东塔', 'Head to Lepu East Tower.'] },
        { at: 2059 / 30, stage: ['寻找大厦入口', 'Find the building entrance.'] },
        { at: 85.5, inset: 'photo', stage: ['找到照片中的换乘电梯', 'Find the elevator in the photo.'] },
        { at: 2935 / 30, stage: ['进入电梯', 'Enter the elevator.'] },
        { at: 3116 / 30, stage: ['转身面向电梯门', 'Turn to face the doors.'] },
        { at: 3146 / 30, stage: ['走出电梯', 'Exit the elevator.'] },
        { at: 3377 / 30, stage: ['寻找七楼闸机', 'Find the gates on level 7.'] },
      ],
      previewInstruction: ['坐照片里的电梯，把外卖送到七楼闸机口。', 'Use the elevator shown to deliver my order to the gates on level 7.'],
      instruction: ['把外卖送到乐普大厦东塔七楼闸机处，上楼要乘坐照片里的换乘电梯。', 'Deliver the order to the gates on the seventh floor of Lepu East Tower. Take the transfer elevator shown in the photo.'],
      steps: [
        [0, '夜间过街', 'Cross at night',
          '机器人带着外卖穿过路口，沿人行道前往乐普大厦东塔。', 'Carrying the order, the robot crosses the street and follows the sidewalk to Lepu East Tower.'],
        [77, '找到大堂入口', 'Find the lobby',
          '机器人沿亮着灯的玻璃外墙转弯，靠近大堂入口。', 'The robot rounds the illuminated glass facade and approaches the lobby entrance.'],
        [86, '按照片找电梯', 'Match the elevator',
          '左上角出现换乘电梯的照片。机器人穿过大堂，靠近照片中的电梯。', 'A reference photo appears at the top left. The robot crosses the lobby to the elevator in the photo.'],
        [102, '进入电梯', 'Enter the elevator',
          '机器人进入轿厢，转身面向电梯门。', 'The robot enters the elevator and turns to face the doors.'],
        [110, '出梯找闸机', 'Find the gates on level 7',
          '到达七楼后，机器人驶出电梯，转向亮着蓝灯的闸机。', 'On level 7, the robot exits and turns toward the gates lit in blue.'],
      ],
    },
    'camera-operator': {
      instruction: ['跟拍穿黑色上衣、灰色裤子的滑板行人。', 'Film the skateboarder in a black top and gray pants.'],
      steps: [
        [0, '从身后跟拍', 'Start from behind',
          '滑板进入连廊，机器人跟在后方。', 'The robot follows the skateboarder into the covered walkway.'],
        [18, '转到侧面', 'Track from the side',
          '滑板经过涂鸦墙，机载画面中可以看到人物的侧面。', 'The onboard camera catches a side view as the rider passes the mural.'],
        [48, '跟随转向', 'Follow the turn',
          '人物改变方向，机器人绕到一侧，镜头仍对着滑板行人。', 'As the rider changes direction, the robot moves to the side and keeps the camera on the rider.'],
        [90, '穿过明暗交界', 'Move through changing light',
          '人物从连廊开口滑向店面，背景从明亮的室外切换到玻璃橱窗。', 'The background changes from a bright opening to shop windows as the rider rolls past.'],
      ],
    },
  };

  const root = document.getElementById('real-world');
  const tasks = document.getElementById('demo-tasks');
  const moments = [...root.querySelectorAll('.demo-highlights button')];
  const photoViews = root.querySelector('#photo-views').content;
  const records = root.querySelector('#demo-records').content;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const optionFor = key => tasks.querySelector('[data-clip="' + key + '"]');

  const english = () => document.documentElement.lang === 'en';

  function createPlayer(layout) {
    const find = selector => layout.querySelector(selector);
    const player = find('.demo-player');
    let guide;
    let hints = [];
    const video = find('video');
    const translation = find('.demo-translation');
    const captions = find('.demo-captions');
    const toggle = find('.demo-play');
    const fullscreen = find('.demo-fullscreen');
    const progress = find('input');
    const elapsed = find('.demo-time');
    const total = find('.demo-duration');
    const error = find('.demo-error');
    const list = find('.demo-notes ol');
    let visible = false;
    let paused = reduced.matches;
    let activeKey;
    let clip;
    let buttons;
    let pending = null;

    function clock(value) {
      const two = (n) => String(Math.floor(n)).padStart(2, '0');
      return two(value / 60) + ':' + two(value % 60);
    }

    // The captions use the 30 fps web exports. The clock shown in the film is independent.
    const historyList = translation.querySelector('ol');
    let track;
    let shown;
    function setTrack(key) {
      const frames = records.querySelector('[data-track="' + key + '"]');
      track = frames ? Array.from(frames.children, frame => ({
        at: Number(frame.dataset.frame) / 30,
        stamp: frame.dataset.clock,
        action: [frame.alt, frame.dataset.altEn],
        reason: frame.dataset.reasonEn,
      })) : clip.cues || [{ at: 0 }];
      captions.dataset.film = key;
    }

    function label(parent, className, value = '') {
      const node = document.createElement('span');
      node.className = className;
      node.textContent = value;
      parent.append(node);
      return node;
    }

    function showDecisions(index) {
      const cue = track[index];
      translation.querySelector('strong').textContent = clip.instruction[1];
      // Rebuild from the source timeline so rewinding cannot leave later decisions visible.
      historyList.replaceChildren(...track.slice(Math.max(0, index - 2), index + 1).map(entry => {
        const row = document.createElement('li');
        const time = document.createElement('time');
        time.textContent = entry.stamp;
        row.append(time);
        label(row, 'film-action', entry.action[1]);
        return row;
      }));
      translation.querySelector('p').textContent = cue.reason;
    }

    function showPrompt(view, title, instruction) {
      const prompt = label(view, 'film-prompt');
      label(prompt, 'film-heading', title);
      label(prompt, 'film-text', instruction);
      label(view, 'film-tag pano', 'Panorama');
    }

    function showApplication(key, cue) {
      const card = label(captions, 'film-application');
      const header = label(card, 'film-heading', key === 'camera-operator' ? 'Robot camera operator' : 'Last-mile delivery');
      if (cue.leg) label(header, 'film-leg', cue.leg + ' / 03');
      label(card, 'film-subheading', 'Instruction');
      label(card, 'film-text', clip.instruction[1]);
      if (cue.stage) {
        label(card, 'film-subheading', 'Current task');
        label(card, 'film-stage', cue.stage[1]);
      }
      if (cue.inset === 'map') label(captions, 'film-tag map', 'Route');
      if (cue.inset === 'photo') label(captions, 'film-tag map photo', 'Target image');
      if (key === 'camera-operator') label(captions, 'film-tag reference', 'Onboard');
      label(captions, 'film-tag pano', 'Panorama');
    }

    function renderCaptions(time) {
      const index = track.findLastIndex(cue => cue.at <= time + 0.001);
      if (index === shown || index < 0) return;
      shown = index;
      const cue = track[index];
      const key = activeKey;
      const en = english();
      const lang = en ? 1 : 0;
      const instruction = clip.instruction[lang];
      const targets = en ? cue.en : cue.zh;
      const description = cue.title || cue.waiting || cue.stage || cue.action;
      video.setAttribute('aria-label', [instruction, ...new Set(targets), description?.[lang]].filter(Boolean).join(' · '));

      // Chinese is already part of the footage. Leave its panel, transitions and insets intact.
      captions.replaceChildren();
      captions.classList.toggle('montage', !!targets);
      translation.hidden = !en || !cue.stamp;
      if (!en) return;
      if (cue.stamp) {
        showDecisions(index);
        label(captions, 'film-tag pano', 'Panorama');
        if (['clinic', 'gym', 'massage-chairs'].includes(key)) label(captions, 'film-tag map', 'Floor plan');
        return;
      }
      const title = optionFor(key).querySelector('span').textContent;
      if (cue.title || cue.waiting) {
        const card = label(captions, cue.waiting ? 'film-wait' : 'film-title');
        if (cue.title) label(card, 'film-heading', clip.heading || title);
        label(card, 'film-text', (cue.title || cue.waiting)[1]);
      } else if (targets) {
        for (const target of targets) {
          const view = label(captions, 'film-view');
          showPrompt(view, title, target);
          if (cue.reference) label(view, 'film-tag reference', 'Reference');
        }
      } else if (cue.stage || key === 'camera-operator') {
        showApplication(key, cue);
      } else {
        showPrompt(captions, title, instruction);
        if (key === 'ar-navigation') label(captions, 'film-tag reference', 'Reference');
        if (cue.note) label(captions, 'film-note', cue.note);
      }
    }

    function updateTime() {
      if (!clip) return;
      const time = pending ?? video.currentTime;
      if (guide) {
        const hint = hints.findLast(item => Number(item.dataset.cue) <= time);
        if (hint && !hint.classList.contains('current')) {
          guide.querySelector('.current')?.classList.remove('current');
          hint.classList.add('current');
        }
      }
      if (!video.requestVideoFrameCallback || video.paused || video.seeking) renderCaptions(time);
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      elapsed.textContent = clock(time);
      total.textContent = duration ? clock(duration) : '--:--';
      progress.disabled = !duration;
      progress.max = duration || 1;
      progress.value = time;
      progress.style.setProperty('--played', (duration ? 100 * progress.valueAsNumber / duration : 0) + '%');
      progress.setAttribute('aria-valuetext', elapsed.textContent + ' / ' + total.textContent);
      // Each step starts at the indicated frame and lasts until the next cue.
      const index = buttons.findLastIndex(button => Number(button.dataset.time) <= time + 0.001);
      const active = buttons[index];
      if (!active?.hasAttribute('aria-current')) {
        list.querySelector('[aria-current]')?.removeAttribute('aria-current');
        active?.setAttribute('aria-current', 'step');
        if (clip === clips['coffee-meal']) {
          buttons.forEach((button, i) => button.classList.toggle('done', i < index));
        }
      }
    }

    function controls() {
      const en = english();
      const expanded = document.fullscreenElement === player;
      toggle.classList.toggle('playing', !video.paused);
      toggle.setAttribute('aria-label', video.paused ? (en ? 'Play' : '播放') : (en ? 'Pause' : '暂停'));
      fullscreen.setAttribute('aria-label', expanded ? (en ? 'Exit fullscreen' : '退出全屏') : (en ? 'Fullscreen' : '全屏'));
      progress.setAttribute('aria-label', en ? 'Playback position' : '播放进度');
    }

    function translate() {
      if (!clip) return;
      shown = -1;
      renderCaptions(pending ?? video.currentTime);
      const en = english();
      const lang = en ? 1 : 0;
      controls();
      buttons.forEach((button, index) => {
        const step = clip.steps[index];
        button.querySelector('strong').textContent = step[1 + lang];
        button.querySelector('span').textContent = step[3 + lang];
      });
    }

    function sync() {
      if (!clip) return;
      if (!visible || document.hidden || paused) {
        video.pause();
        if (visible && video.preload === 'none') video.preload = 'metadata';
      } else if (video.paused) {
        video.play().catch(() => controls());
      }
    }

    function seek(time) {
      if (video.readyState) {
        pending = null;
        video.currentTime = time;
      } else {
        pending = time;
        video.preload = 'auto';
      }
      updateTime();
    }

    function buildWalkthrough(key) {
      buttons = clip.steps.map(([start]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-controls', video.id);
        button.innerHTML = '<time></time><strong></strong><span></span>';
        if (key === 'burger-photo') {
          const frame = photoViews.querySelector('[data-step-start="' + start + '"]');
          if (frame) button.append(frame.cloneNode());
        }
        const stamp = button.querySelector('time');
        stamp.textContent = clock(start);
        stamp.dateTime = 'PT' + start + 'S';
        button.dataset.time = start;
        return button;
      });
      list.replaceChildren(...buttons.map((button) => {
        const item = document.createElement('li');
        item.append(button);
        return item;
      }));
    }

    function select(key, time = 0, play = false) {
      visibility.observe(player);
      activeKey = key;
      if (play) paused = false;
      const option = optionFor(key);
      if (clip === clips[key]) {
        seek(time);
        sync();
        return;
      }
      clip = clips[key];
      if (guide) guide.hidden = true;
      guide = find('[data-guide="' + key + '"]');
      if (guide) {
        hints = [...guide.querySelectorAll('[data-cue]')];
        guide.hidden = false;
      }
      setTrack(key);
      buildWalkthrough(key);
      for (const button of buttons) {
        button.onclick = () => seek(Number(button.dataset.time));
      }

      video.pause();
      pending = time || null;
      error.hidden = true;
      video.poster = option.querySelector('img').src;
      video.src = option.dataset.src;
      video.load();
      translate();
      updateTime();
      sync();
    }

    progress.oninput = () => seek(progress.valueAsNumber);
    video.onloadedmetadata = () => {
      if (pending !== null) seek(pending);
      else updateTime();
    };
    // A montage can change its panel count on a single cut between timeupdate events.
    if (video.requestVideoFrameCallback) {
      video.requestVideoFrameCallback(function onFrame(_, { mediaTime }) {
        renderCaptions(mediaTime);
        video.requestVideoFrameCallback(onFrame);
      });
    }
    video.ontimeupdate = updateTime;
    video.onplay = video.onpause = controls;
    video.onerror = () => {
      error.hidden = false;
      controls();
    };
    toggle.onclick = video.onclick = () => {
      paused = !video.paused;
      if (video.error) {
        error.hidden = true;
        video.load();
        paused = false;
      }
      sync();
    };
    fullscreen.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
    fullscreen.onclick = () => {
      if (document.fullscreenElement === player) document.exitFullscreen();
      else if (document.fullscreenEnabled) player.requestFullscreen();
      else video.webkitEnterFullscreen();
    };
    document.addEventListener('fullscreenchange', controls);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', () => {
      paused = reduced.matches;
      sync();
    });
    new MutationObserver(translate).observe(document.documentElement, {
      attributes: true, attributeFilter: ['lang'],
    });
    const visibility = new IntersectionObserver(entries => {
      visible = entries.at(-1).intersectionRatio >= 0.35;
      sync();
    }, { threshold: 0.35 });
    return {
      select,
      get position() { return pending ?? video.currentTime; },
      close() {
        // A reopened player needs a fresh visibility reading before it can resume.
        visibility.disconnect();
        visibility.takeRecords();
        visible = false;
        paused = true;
        video.pause();
      },
    };
  }

  const intro = createPlayer(root.querySelector('.demo-layout'));
  const linkedMoment = () => moments.find(item => '#' + item.id === location.hash);

  function showMoment(moment) {
    for (const item of moments) item.setAttribute('aria-pressed', item === moment);
    intro.select(moment.dataset.moment, Number(moment.dataset.time));
  }
  for (const moment of moments) {
    moment.onclick = () => {
      showMoment(moment);
      if (location.hash === '#beyond' || linkedMoment()) history.replaceState(history.state, '', '#' + moment.id);
    };
  }

  // All task groups share a dialog for watching and switching full videos.
  const detail = document.getElementById('task-detail');
  const viewer = createPlayer(detail.querySelector('.demo-layout'));
  const name = detail.querySelector('#task-name');
  const instruction = detail.querySelector('#task-instruction');
  const closeButton = detail.querySelector('.task-close');
  const previousVideo = detail.querySelector('.task-prev');
  const nextVideo = detail.querySelector('.task-next');
  const count = detail.querySelector('.task-count');
  const refreshPreviews = [];
  const revealClip = new WeakMap();
  // Keep the playhead per case even when its inline video is unloaded.
  const positions = new WeakMap();
  let selected = null;

  function renderDetail() {
    if (!selected) return;
    const en = english();
    const items = [...selected.parentElement.children];
    name.textContent = selected.querySelector('span').textContent;
    instruction.textContent = clips[selected.dataset.clip].instruction[en ? 1 : 0];
    count.textContent = (items.indexOf(selected) + 1) + ' / ' + items.length;
    const first = !selected.previousElementSibling;
    const last = !selected.nextElementSibling;
    if ((first && document.activeElement === previousVideo) || (last && document.activeElement === nextVideo)) {
      name.focus({ preventScroll: true });
    }
    previousVideo.disabled = first;
    nextVideo.disabled = last;
    previousVideo.ariaLabel = previousVideo.title = en ? 'Previous video' : '上一条视频';
    nextVideo.ariaLabel = nextVideo.title = en ? 'Next video' : '下一条视频';
    closeButton.ariaLabel = closeButton.title = en ? 'Close video (Esc)' : '关闭视频（Esc）';
  }
  function saveDetailPosition() {
    const time = viewer.position;
    positions.set(selected, time);
    const inline = selected.querySelector('video');
    if (inline) inline.currentTime = time;
  }

  function showClip(option) {
    if (selected) saveDetailPosition();
    selected = option;
    renderDetail();
    if (!detail.open) {
      // Switching the page language can reflow everything above the original tile.
      const top = option.getBoundingClientRect().top;
      detail.showModal();
      refreshPreviews.forEach(sync => sync());
      detail.onclose = () => {
        saveDetailPosition();
        viewer.close();
        revealClip.get(selected)();
        selected = null;
        if (top >= 0 && top < innerHeight) {
          window.scrollBy({ top: option.getBoundingClientRect().top - top, behavior: 'instant' });
        }
        refreshPreviews.forEach(sync => sync());
      };
    }
    detail.scrollTop = 0;
    const start = option.querySelector('video')?.currentTime ?? positions.get(option) ?? 0;
    viewer.select(option.dataset.clip, start, true);
  }
  previousVideo.onclick = () => showClip(selected.previousElementSibling);
  nextVideo.onclick = () => showClip(selected.nextElementSibling);
  closeButton.onclick = () => detail.close();
  detail.querySelector('.demo-notes').addEventListener('click', event => {
    if (event.target.closest('button')) detail.scrollTop = 0;
  });
  detail.addEventListener('keydown', event => {
    if (document.fullscreenElement || event.target.matches('input') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') previousVideo.click();
    else if (event.key === 'ArrowRight') nextVideo.click();
    else return;
    event.preventDefault();
  });
  // Ignore drags that start inside the player and end on the backdrop.
  function onBackdrop(event) {
    if (event.target !== detail) return false;
    const rect = detail.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom;
  }
  let outside = false;
  detail.addEventListener('pointerdown', event => { outside = onBackdrop(event); });
  detail.addEventListener('click', event => {
    if (outside && onBackdrop(event)) detail.close();
  });
  new MutationObserver(renderDetail).observe(document.documentElement, {
    attributes: true, attributeFilter: ['lang'],
  });

  function setupCarousel(row, browse, items, syncPreviews) {
    const previous = browse.querySelector('.case-previous');
    const next = browse.querySelector('.case-next');
    const position = browse.querySelector('.case-position');
    const scrub = browse.querySelector('.case-scrub');
    const total = items.length;
    scrub.max = total;
    let current = 0;
    row.classList.add('case-carousel');

    function select(index, focus = false) {
      current = (index + total) % total;
      items.forEach((item, i) => {
        // Use the nearest copy on the circular track without duplicating players.
        let offset = i - current;
        if (offset > total / 2) offset -= total;
        if (offset < -total / 2) offset += total;
        item.style.setProperty('--slot', offset);
        item.inert = Math.abs(offset) > 1;
        item.tabIndex = offset === 0 ? 0 : -1;
        if (offset === 0) {
          item.setAttribute('aria-current', 'true');
          item.setAttribute('aria-haspopup', 'dialog');
          item.setAttribute('aria-controls', detail.id);
        } else {
          item.removeAttribute('aria-current');
          item.removeAttribute('aria-haspopup');
          item.removeAttribute('aria-controls');
        }
      });
      position.textContent = (current + 1) + ' / ' + total;
      scrub.value = current + 1;
      scrub.style.setProperty('--progress', (100 * current / (total - 1)) + '%');
      if (focus) items[current].focus({ preventScroll: true });
      syncPreviews();
    }

    scrub.oninput = () => select(scrub.valueAsNumber - 1);
    previous.onclick = () => select(current - 1);
    next.onclick = () => select(current + 1);
    row.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      select(current + (event.key === 'ArrowLeft' ? -1 : 1), true);
    });

    let drag = null;
    let moved = false;
    row.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      moved = false;
      drag = { id: event.pointerId, start: event.clientX, width: items[current].offsetWidth };
    });
    row.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.start;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) {
        row.setPointerCapture(drag.id);
        row.classList.add('dragging');
        moved = true;
      }
      row.style.setProperty('--drag', Math.max(-1, Math.min(1, dx / drag.width)));
    });
    function endDrag(event) {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.start;
      const threshold = Math.min(40, drag.width * 0.12);
      drag = null;
      row.classList.remove('dragging');
      row.style.removeProperty('--drag');
      if (event.type === 'pointerup' && moved && Math.abs(dx) >= threshold) {
        select(current - Math.sign(dx));
      }
    }
    row.addEventListener('pointerup', endDrag);
    row.addEventListener('pointercancel', endDrag);
    row.addEventListener('lostpointercapture', event => {
      if (event.target === row) endDrag(event);
    });

    // Let vertical wheel events scroll the page. Ignore trackpad momentum after one step.
    let distance = 0;
    let idle;
    row.addEventListener('wheel', event => {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      clearTimeout(idle);
      idle = setTimeout(() => { distance = 0; }, 160);
      if (Math.abs(distance) >= 28) return;
      distance += event.deltaX * (event.deltaMode ? 28 : 1);
      if (Math.abs(distance) >= 28) select(current + Math.sign(distance));
    }, { passive: false });

    items.forEach((item, i) => {
      revealClip.set(item, () => select(i, true));
      item.onclick = event => {
        if (event.detail && moved) return;
        if (i !== current) select(i);
        else showClip(item);
      };
    });
    select(0);
  }

  const browseTemplate = tasks.querySelector('template').content;
  function setupGallery(block) {
    const row = block.querySelector('.demo-cases');
    const items = [...row.children];
    const browse = browseTemplate.querySelector('.task-browse').cloneNode(true);
    browse.setAttribute('aria-labelledby', row.getAttribute('aria-labelledby'));
    row.after(browse);
    const motion = browse.querySelector('.task-motion');
    let animate = !reduced.matches;

    // Only play full videos when the image itself is in view, even if the caption is still visible.
    const visible = new Set();
    function syncPreviews() {
      for (const item of items) {
        const preview = item.querySelector('video');
        if (!visible.has(item) || !item.hasAttribute('aria-current')) {
          if (!preview) continue;
          preview.pause();
          positions.set(item, preview.currentTime);
          preview.removeAttribute('src');
          preview.load();
          preview.remove();
        } else if (detail.open || !animate || document.hidden) {
          preview?.pause();
        } else if (preview) {
          if (preview.paused) preview.play().catch(() => {});
        } else {
          const loop = document.createElement('video');
          loop.hidden = true;
          loop.muted = true;
          loop.loop = true;
          loop.playsInline = true;
          loop.setAttribute('aria-hidden', 'true');
          loop.src = item.dataset.src;
          const start = positions.get(item);
          if (start) loop.currentTime = start;
          loop.onplaying = () => { loop.hidden = false; };
          item.querySelector('img').after(loop);
          loop.play().catch(() => {});
        }
      }
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const option = entry.target.parentElement;
        if (entry.intersectionRatio >= 0.25) visible.add(option);
        else visible.delete(option);
      }
      syncPreviews();
    }, { threshold: 0.25 });
    refreshPreviews.push(syncPreviews);
    document.addEventListener('visibilitychange', syncPreviews);
    reduced.addEventListener('change', () => {
      animate = !reduced.matches;
      renderGallery();
    });

    function renderGallery() {
      const en = english();
      const lang = en ? 1 : 0;
      browse.querySelector('.case-scrub').ariaLabel = en ? 'Select example' : '选择案例';
      browse.querySelector('.case-previous').ariaLabel = en ? 'Previous example' : '上一个案例';
      browse.querySelector('.case-next').ariaLabel = en ? 'Next example' : '下一个案例';
      items.forEach(item => {
        const clip = clips[item.dataset.clip];
        item.querySelector('small').textContent = (clip.previewInstruction ?? clip.instruction)[lang];
      });
      motion.ariaLabel = animate ? (en ? 'Pause video' : '暂停视频') : (en ? 'Play video' : '播放视频');
      motion.querySelector('path').setAttribute('d', animate ? 'M3 2h3v12H3zM10 2h3v12h-3z' : 'M3 1v14l11-7z');
      syncPreviews();
    }
    for (const option of items) {
      option.append(document.createElement('small'));
      observer.observe(option.querySelector('img'));
    }
    setupCarousel(row, browse, items, syncPreviews);
    motion.onclick = () => {
      animate = !animate;
      renderGallery();
    };
    new MutationObserver(renderGallery).observe(document.documentElement, {
      attributes: true, attributeFilter: ['lang'],
    });
    renderGallery();
  }

  for (const block of tasks.querySelectorAll('.task-block')) setupGallery(block);

  function restoreSelection() {
    if (['#turning-corner', '#two-stops'].includes(location.hash)) {
      history.replaceState(history.state, '', '#long-delivery');
      moments[0].scrollIntoView();
    }
    const moment = linkedMoment();
    if (moment) showMoment(moment);
    else if (location.hash === '#beyond') showMoment(moments[0]);
    else if (location.hash === '#limits' || location.hash === '#error-recovery') {
      history.replaceState(history.state, '', '#long-range');
      document.getElementById('long-range').scrollIntoView();
    } else if (location.hash === '#interaction') {
      history.replaceState(history.state, '', '#applications');
      document.getElementById('applications').scrollIntoView();
      showClip(optionFor('camera-operator'));
    }
  }
  showMoment(linkedMoment() || moments[0]);
  if (['#interaction', '#limits', '#error-recovery', '#turning-corner', '#two-stops'].includes(location.hash)) restoreSelection();
  addEventListener('hashchange', restoreSelection);
})();
