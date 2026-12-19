// Original pixel-art icons for toolbar tools. '.' is transparent.
export const ICON_ART = {
  // ---------- Animals ----------
  sheep: { pal: { W: '#f6f2ea', w: '#d8d0c0', k: '#2a2a2a', e: '#ffffff' }, rows: [
    '............', '...WWWWW....', '..WWwWWWWkk.', '.WWWWWWWWkek', '.WwWWWWWWkkk', '..WWWWwWW...', '...k.k.k.k..', '...k.k.k.k..'] },
  cow: { pal: { o: '#2a2a2a', W: '#f4f0e8', k: '#1a1a1a', h: '#e8dcc0', e: '#ffffff', p: '#f2a0a0' }, rows: [
    '..........h.', 'oooooooooohk', 'oWWkkWWWWokk', 'oWkkkWWWWkek', 'oWWWWWkkWokp', 'oWWWWkkkWo..', '.ooooooooo..', '.k.k....k.k.', '.k.k....k.k.'] },
  chicken: { pal: { W: '#fbf8f0', w: '#d8d0c0', r: '#e8302a', y: '#ffa21a', k: '#1a1a1a' }, rows: [
    '......rr..', '.....rWW..', '.....WkWy.', '.....WWW..', '.WWWWWWW..', 'WWwWWWWW..', 'WWWwwWW...', '.WWWWW....', '..y.y.....', '..y.y.....'] },
  rabbit: { pal: { b: '#c8b49a', B: '#a8947a', w: '#ffffff', k: '#1a1a1a', p: '#f2a0a0' }, rows: [
    '......b.b.', '......bpb.', '......bbb.', '.....bbkbb', '.bbbbbbbbp', 'bbbbbbbbb.', 'wbbBbbbbb.', '.bbbbbbb..', '..B....B..'] },
  deer: { pal: { a: '#e0d0a8', d: '#b5733a', w: '#f4e6cc', k: '#2a1a10' }, rows: [
    '.a.a........', '.aaa........', '..dd........', '.dkdd.......', '..ddddddddd.', '...ddwddwddd', '...ddddddddd', '....d.d..d.d', '....d.d..d.d', '....k.k..k.k'] },
  cat: { pal: { o: '#e08a3a', O: '#b8662a', e: '#2a2a2a', w: '#ffffff' }, rows: [
    'o.o.........', 'ooo.......o.', 'eoe......o..', 'ooow.....o..', '.ooOoOoOoo..', '.oooooooo...', '.oo....oo...', '.o.o..o.o...'] },
  dog: { pal: { b: '#a8743a', B: '#7a5228', k: '#1a1a1a', n: '#1a1a1a', t: '#e85a6a' }, rows: [
    'BB..........', 'bkb.......b.', 'bbbn.....b..', 'bbt.....b...', '.bbbbbbbb...', '.bBbbbBbbb..', '.bb....bb...', '.b.b..b.b...'] },
  wolf: { pal: { g: '#8a8e96', G: '#6a6e76', w: '#d8dce4', k: '#ffd23a', n: '#1a1a1a' }, rows: [
    'g.g.......g.', 'ggg......g..', 'gkgn....g...', 'gwg....g....', '.gggggggg...', '.gGgggGggg..', '.gg....gg...', '.g.g..g.g...'] },
  bear: { pal: { b: '#6b4423', B: '#4a2e16', k: '#1a1a1a', n: '#1a1a1a', m: '#a87a50' }, rows: [
    '.b.b........', 'bbbbb.......', 'bkbbbbbbbb..', 'mmnbbbbbbbbb', '.bbbbBbbbbbb', '.bbbbbbbbBbb', '.bbb....bbb.', '.BB.....BB..'] },
  fox: { pal: { o: '#e8762a', O: '#c45a1a', w: '#ffffff', k: '#1a1a1a' }, rows: [
    'o.o.........', 'ooo.........', 'oko.......ww', 'wwo.....oooO', '.oooooooooo.', '.oOooooOoo..', '..o....o....', '..k.k..k.k..'] },
  fish: { pal: { b: '#ff8a3a', B: '#e0601a', w: '#ffffff', k: '#1a1a1a', W: '#3d8ad8' }, rows: [
    '....bb......', '..bbBbbb..b.', '.bwbbBbbbbb.', 'bkbbbBbbbbb.', '.bbbbBbbbbb.', '..bbBbbb..b.', '....bb......', 'W.WW..W.WW.W'] },
  crab: { pal: { r: '#e8402a', R: '#b02a1a', k: '#1a1a1a', w: '#ffffff' }, rows: [
    'rr........rr', 'r.r......r.r', '.rr.wkkw.rr.', '..rrrrrrrr..', '.rrRrrrrRrr.', '..rrrrrrrr..', '.r.r....r.r.', 'r..r....r..r'] },

  // ---------- Creatures ----------
  dragon: { pal: { w: '#8a2a1a', r: '#d8402a', Y: '#ffd25a', k: '#ffff80', o: '#3a0a0a' }, rows: [
    '..w......w..', '.ww.rrrr.ww.', 'www.rkrr.www', 'wwwrrrrrrwww', '.wrrrrrrrrw.', '..rrYYYYrr..', '..rrYYYYrr..', '...rrrrrr..r', '...r.rr.r.r.', '...r....rr..'] },
  sandworm: { pal: { P: '#c87a5a', w: '#fff8e0', o: '#4a2418', S: '#a85a3a', s: '#7a3a22', y: '#f0c95a', k: '#1a0a05' }, rows: [
    '...oooooo...', '..oPPPPPPo..', '.oPwPwPwPPo.', '.oPkkkkkkPo.', '.oPkkkkkkPo.', '.oPwPwPwPPo.', '..oPPPPPPo..', '..oSSSSSSo..', '..oSsSSsSo..', '..oSSSSSSo..', 'yyyyyyyyyyyy'] },
  slime: { pal: { G: '#5fd85a', L: '#c8ffb0', g: '#3a9a3a', k: '#1a3a1a', o: '#1a3a1a' }, rows: [
    '....oooo....', '...oGGGLo...', '..oGGGGGLo..', '.oGGkGGkGGo.', '.oGGGGGGGGo.', 'oGGGGggGGGGo', 'oGGGGGGGGGGo', 'oggggggggggo', '.oooooooooo.'] },
  skeleton: { pal: { W: '#ece6d6', k: '#1a1a1a' }, rows: [
    '..WWWW..', '.WWWWWW.', '.WkWWkW.', '.WWWWWW.', '..WkkW..', '...WW...', '.WWWWWW.', 'W.WWWW.W', 'W.W..W.W', '..W..W..', '..W..W..', '.WW..WW.'] },
  ghost: { pal: { W: '#e8f0ff', o: '#6a7ab0', k: '#2a2a4a' }, rows: [
    '...oooo...', '..oWWWWo..', '.oWWWWWWo.', '.oWkWWkWo.', '.oWWWWWWo.', '.oWWkkWWo.', '.oWWWWWWo.', '.oWWWWWWo.', '.oWoWWoWo.', '.o.o..o.o.'] },
  bramble: { pal: { G: '#3a8a2a', L: '#7fd055', g: '#5a3a1a', t: '#8a5a2a', Y: '#ffe14a', k: '#1a2a10', o: '#1a2a10', b: '#5a3a1e' }, rows: [
    '..g.oooo.g..', '.goGGLLGGog.', 'oGGGGGGGGGGo', 'oGGYGGGGYGGo', 'oGtGGGGGGtGo', '.oGGGkkGGGo.', '..oGGGGGGo..', '..ob....bo..', '..bb....bb..'] },
  skyjelly: { pal: { P: '#b8a0ff', L: '#ffffff', p: '#8a6ad8', o: '#4a3a8a', y: '#c0b0ff', Y: '#ffff80' }, rows: [
    '...oooooo...', '..oPPPPLPo..', '.oPPPPPPLPo.', '.oPPPPPPPPo.', '.oppppppppo.', '..y.y..y.y..', '..y..y.y..y.', '...y.y..y...', '..y..y.y.y..', '...Y...Y....'] },

  // ---------- Disasters ----------
  fire: { pal: { o: '#2a0a00', R: '#e8401a', Y: '#ffd23a', W: '#fff6c0' }, rows: [
    '.....o......', '....oRo.....', '...oRRo..o..', '...oRYRooRo.', '..oRRYRoRRo.', '.oRRYYRRRYo.', '.oRYYWYRYYRo', 'oRYYWWWYYYRo', 'oRYWWWWWYYRo', 'oRYYWWWYYRo.', '.oRYYYYYRo..', '..ooooooo...'] },
  meteor: { pal: { M: '#6e5a4a', m: '#4a3a2e', R: '#ff6a1a', Y: '#ffd23a', o: '#3a1a0a' }, rows: [
    '..........Y.', '.........YR.', '........YR..', '.......YR...', '....ooYR....', '...oRRRo....', '..oRYYRRo...', '.oRYMMYRo...', '.oRMMmMRo...', '.oRMmMMRo...', '..oRRRRo....', '...oooo.....'] },
  lightning: { pal: { o: '#2a3a8a', Y: '#fff6a0', W: '#ffffff' }, rows: [
    '.....oooo...', '....oYYo....', '...oYWo.....', '..oYWo......', '.oYYYYYYo...', '..ooooYYo...', '.....oYo....', '....oYo.....', '...oYo......', '..oYo.......', '..oo........'] },
  earthquake: { pal: { G: '#5fbb3c', g: '#3f8f2e', M: '#8d5d36', m: '#6d4527', k: '#1a1008', o: '#ffffff' }, rows: [
    '..o.....o...', '.o.......o..', '..o.....o...', 'GGGGGkGGGGGG', 'gggggkkggggg', 'MMMMMMkMMMMM', 'MmMMMkkMMmMM', 'MMMMkMMMMMMM', 'MMmMkkMMMMmM', 'MMMMMkMMMMMM', 'MmMMMMMMmMMM'] },
  tornado: { pal: { W: '#c8d0d8', w: '#a0aab4', o: '#5a6470' }, rows: [
    'oooooooooooo', '.oWWwWWWwWo.', '..oWWWwWWo..', '...oWwWWo...', '....oWWWo...', '....oWwo....', '.....oWWo...', '.....oWo....', '......oWo...', '......oo....'] },
  flood: { pal: { B: '#3d8ad8', b: '#a8d8ff', R: '#c0392b', W: '#e8dcc0', o: '#2a1a10' }, rows: [
    '....oo......', '...oRRo.....', '..oRRRRo....', '.oRRRRRRo...', '..oWWWWo....', 'BBBBBBBBBBBB', 'BbBBbBBbBBbB', 'BBBBBBBBBBBB', 'bBBbBBBbBBbB', 'BBBBBBBBBBBB'] },
  volcano: { pal: { M: '#6e7077', m: '#4c4e55', R: '#ff6a1a', Y: '#ffe066', o: '#2a2a2a' }, rows: [
    '....R..R....', '.....RYR....', '....oYYo....', '....oRRo....', '...oMRmMo...', '...oMMMmo...', '..oMMRMMmo..', '..oMMMMMMmo.', '.oMMMMMRMMmo', '.oMMMMMMMMmo', 'oMMMMMMMMMMo', 'oooooooooooo'] },
  acidrain: { pal: { C: '#8aa060', c: '#6a7a48', o: '#3a4a2a', g: '#a8ff3a' }, rows: [
    '...oooo.....', '..oCCCCoo...', '.oCCCCCCCo..', 'oCCCcCCCCCo.', 'oooooooooooo', '.g...g...g..', '..g...g...g.', '.g...g...g..', '..g...g...g.'] },
  plague: { pal: { P: '#b8d88a', k: '#2a3a1a', g: '#7fd03a', o: '#3a4a2a' }, rows: [
    '...oooooo...', '..oPPPPPPo..', '.oPPPPPPPPo.', '.oPkkPPkkPo.', '.oPkkPPkkPo.', '.oPPPkkPPPo.', '..oPPPPPPo..', '...oPoPoPo..', '...oooooo...', '.g......g...', 'g..g..g...g.'] },
  blizzard: { pal: { W: '#ffffff', B: '#9fd2ea', o: '#4a7a9a' }, rows: [
    '.....W.....', '..W..W..W..', '...W.W.W...', '....WWW....', 'WWWWWBWWWWW', '....WWW....', '...W.W.W...', '..W..W..W..', '.....W.....'] },

  // ---------- Powers ----------
  p_bless: { pal: { Y: '#ffe14a', W: '#ffffff', y: '#e8a836' }, rows: [
    '.....Y......', '.....Y......', '....YWY.....', 'YYYYWWWYYYY.', '....YWY.....', '.....Y......', '.....Y...y..', '.y.......Y..', 'yWy.....yWy.', '.y.......y..'] },
  p_curse: { pal: { P: '#9a4ae0', k: '#1a0a2a', p: '#d080ff', o: '#3a1a5a' }, rows: [
    '...oooooo...', '..oPPPPPPo..', '.oPPkPPkPPo.', '.oPPkPPkPPo.', '.oPPPPPPPPo.', '..oPkPkPko..', '...oPPPPo...', '....oooo....', '..p......p..', '.p.p....p.p.'] },
  p_heal: { pal: { G: '#5fe05a', L: '#b8ffb0', o: '#1a4a1a' }, rows: [
    '....oooo....', '....oLGo....', '....oLGo....', 'oooooLGooooo', 'oLLLLLGGGGGo', 'oGGGGGGGGGGo', 'oooooGGooooo', '....oGGo....', '....oGGo....', '....oooo....'] },
  p_madness: { pal: { R: '#e8402a', k: '#2a0a0a', Y: '#ffe14a', o: '#5a0a0a' }, rows: [
    '...oooooo...', '..oRRRRRRo..', '.oRkRRRRkRo.', '.oRRkRRkRRo.', '.oRYRRRRYRo.', '.oRRRRRRRRo.', '.oRRkkkkRRo.', '.oRkRRRRkRo.', '..oRRRRRRo..', '...oooooo...'] },
  p_friends: { pal: { P: '#ff5a8a', W: '#ffffff', o: '#5a1a2a' }, rows: [
    '.ooo...ooo..', 'oPPPo.oPPPo.', 'oPWPPoPPPPo.', 'oPPPPPPPPPo.', '.oPPPPPPPo..', '..oPPPPPo...', '...oPPPo....', '....oPo.....', '.....o......'] },
  p_enemies: { pal: { W: '#e0e6ee', h: '#ffd25a', b: '#8a5a2a' }, rows: [
    'W..........W', '.W........W.', '..W......W..', '...W....W...', '....W..W....', '.....WW.....', '.....WW.....', '....h..h....', '...hh..hh...', '..b......b..', '.b........b.'] },
  p_shield: { pal: { B: '#4a8ae8', L: '#a8d0ff', Y: '#ffe14a', o: '#1a2a5a' }, rows: [
    '.oooooooooo.', 'oLLBBBBBBBBo', 'oLBBBYYBBBBo', 'oLBBBYYBBBBo', 'oBBYYYYYYBBo', 'oBBYYYYYYBBo', 'oBBBBYYBBBBo', '.oBBBYYBBBo.', '..oBBBBBBo..', '...oBBBBo...', '....oooo....'] },
  p_rain: { pal: { W: '#e8eef6', w: '#c8d2de', o: '#6a7a90', b: '#3d8ad8' }, rows: [
    '...oooo.....', '..oWWWWoo...', '.oWWWWWWWo..', 'oWWWWwWWWWo.', 'oooooooooooo', '.b...b...b..', '..b...b...b.', '.b...b...b..'] },
  p_freeze: { pal: { L: '#bfe5f4', W: '#ffffff', B: '#7ab8d8', o: '#2a5a7a' }, rows: [
    '.oooooooooo.', 'oLLLLLLLLLBo', 'oLWWLLLLLBBo', 'oLWLLLLLLBBo', 'oLLLLLLLLBBo', 'oLLLLLLLLBBo', 'oLLLLLLLLBBo', 'oBBBBBBBBBBo', '.oooooooooo.'] },
  p_speed: { pal: { o: '#3a2a00', Y: '#ffe14a', W: '#ffffff' }, rows: [
    '.....oooo...', '....oYYo....', '...oYWo.....', '..oYWo......', '.oYYYYYYo...', '..ooooYYo...', '.....oYo....', '....oYo.....', '...oYo......', '..oYo.......', '..oo........'] },
  p_age: { pal: { Y: '#f0c95a', o: '#8a5a2a', g: '#bfe5f4' }, rows: [
    'oooooooooo', '.ogYYYYgo.', '..ogYYgo..', '...oYYo...', '....oo....', '...o..o...', '..o.YY.o..', '.ogYYYYgo.', 'oooooooooo'] },
  p_gold: { pal: { Y: '#ffd23a', y: '#d89a1a', W: '#fff8c0', o: '#6a4a0a' }, rows: [
    '...oooooo...', '..oYYYYYYo..', '.oYWyyyyYYo.', '.oYyYYYYyYo.', '.oYyYYYYyYo.', '.oYyYYYYyYo.', '.oYYyyyyYYo.', '..oYYYYYYo..', '...oooooo...'] },

  // ---------- World ----------
  inspect: { pal: { L: '#a8d8ff', W: '#ffffff', o: '#2a2a2a', H: '#8a5a2a' }, rows: [
    '...oooo.....', '..oLLLLo....', '.oLWLLLLo...', '.oLWLLLLo...', '.oLLLLLLo...', '..oLLLLo....', '...ooooHo...', '.......oHHo.', '........oHHo', '.........oo.'] },
  crown: { pal: { Y: '#ffd23a', y: '#c89a1a', R: '#e8402a', B: '#3d8ad8', o: '#4a3000' }, rows: [
    'o....o....o.', 'Yo..oYo..oY.', 'YYooYYYooYY.', 'YYYYYYYYYYY.', 'YRYYYBYYYRY.', 'YYYYYYYYYYY.', 'yyyyyyyyyyy.', 'ooooooooooo.'] },
  scroll: { pal: { W: '#efe3c0', k: '#8a7a5a', o: '#6a4a2a' }, rows: [
    '.oooooooooo.', 'oWWWWWWWWWWo', 'oWkkkkkkkWWo', 'oWWWWWWWWWWo', 'oWkkkkkkWWWo', 'oWWWWWWWWWWo', 'oWkkkkkkkWWo', 'oWWWWWWWWWWo', '.oooooooooo.'] },
  graph: { pal: { R: '#e8402a', B: '#3d8ad8', G: '#5fbb3c', o: '#e0e0e0' }, rows: [
    '.........G..', '.........G..', '......B..G..', '......B..G..', '...R..B..G..', '...R..B..G..', 'oooooooooooo'] },
  flag: { pal: { o: '#2a2a2a', R: '#e23b3b', r: '#a02a2a', W: '#ffffff' }, rows: [
    '.o..........', '.oRRRRRRR...', '.oRRWWRRRR..', '.oRRWWRRr...', '.oRRRRrr....', '.o..........', '.o..........', 'ooo.........'] },
  nametag: { pal: { W: '#ffffff', k: '#2a2a2a', o: '#1a1a1a', s: '#f2c49b', C: '#e23b3b' }, rows: [
    '.oooooooooo.', 'oWWWWWWWWWWo', 'oWkWkkWkkWWo', 'oWWWWWWWWWWo', '.ooooo.oooo.', '.....o......', '.....s......', '....CCC.....', '....C.C.....'] },
  weather: { pal: { Y: '#ffd23a', W: '#f4f6fa', o: '#6a7a90' }, rows: [
    '..Y.........', 'Y.YYY.Y.....', '.YYYYY......', 'YYYYYoooo...', '.YYYoWWWWo..', 'Y.YoWWWWWWo.', '..oWWWWWWWWo', '..oooooooooo'] },

  // ---------- Nature extras ----------
  grow: { pal: { L: '#8fe060', G: '#4fae37', g: '#2f7a25', t: '#7d5430', Y: '#ffe14a' }, rows: [
    '.Y........Y.', 'YWY......Y..', '.Y..LL......', '...LGGL.....', '..LGGgGL.Y..', '...GgGG..YY.', '....tt...Y..', '..L.tt.L....', '.LGGttGGL...', '..GG..GG....'] },
  seed: { pal: { b: '#c8a070', B: '#a07a4a', o: '#4a3010', G: '#5fbb3c', g: '#3f8f2e' }, rows: [
    '...oooo.....', '....oo......', '..obbbbo....', '.obbBbbbo...', '.obGGGGbo...', '.obGgGGbo...', '.obbbbbbo...', '..oooooo.g..', '.........G.g', '..........G.'] },
  rain: { pal: { W: '#f4f6fa', w: '#c8d2de', o: '#5a6a80', b: '#5aa8f0' }, rows: [
    '....oooo....', '..ooWWWWo...', '.oWWWWWWWoo.', 'oWWWWWwWWWWo', 'owwwwwwwwwwo', '.oooooooooo.', '..b..b..b...', '.b..b..b..b.', '..b..b..b...'] },
  eraser: { pal: { P: '#ff8aa8', p: '#d85a7a', W: '#f0f0f0', w: '#c0c0c0', o: '#2a2a2a' }, rows: [
    '......oooo..', '.....oPPPPo.', '....oPPPPPpo', '...oPPPPPpo.', '..oWoPPPpo..', '.oWWWopPo...', 'oWWWwWoo....', 'owWWwo......', '.owwo.......', '..oo........'] },
};
