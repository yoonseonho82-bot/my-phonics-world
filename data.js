// 학습 내용. 단어 표기: 글자 조각을 점으로 나눔. "글자:소리"로 소리를 따로 지정, ":_"는 소리 없는 글자.
// 음원을 바꾸려면 audio/ 폴더의 같은 이름 WAV 파일만 교체하면 됩니다. (낱소리는 p_소리이름.wav)

const PHONES = { // 소리 이름 → 발음 기호(음원 제작용)
  s:'s', ae:'æ', t:'t', p:'p', ih:'ɪ', n:'n', m:'m', d:'d', g:'g', aa:'ɑ', k:'k', eh:'ɛ', uh:'ʌ', r:'ɹ', h:'h',
  b:'b', f:'f', l:'l', j:'dʒ', v:'v', w:'w', ks:'ks', y:'j', z:'z', kw:'kw', sh:'ʃ', ch:'tʃ', th:'θ', dh:'ð', ng:'ŋ',
  ey:'eɪ', ay:'aɪ', ow:'oʊ', uw:'u', yuw:'ju', iy:'i', uu:'ʊ', aw:'aʊ', oy:'ɔɪ', ao:'ɔ', ar:'ɑɹ', or:'ɔɹ', er:'ɝ',
  shn:'ʃən', el:'əl'
};
const DEFAULT = { // 글자 → 기본 소리
  a:'ae', i:'ih', o:'aa', e:'eh', u:'uh', c:'k', ck:'k', ff:'f', ll:'l', ss:'s', x:'ks', qu:'kw', ee:'iy', ea:'iy',
  ai:'ey', ay:'ey', oa:'ow', oo:'uw', ou:'aw', oi:'oy', aw:'ao', ir:'er', ur:'er', igh:'ay', kn:'n', wr:'r', ph:'f', wh:'w',
  tion:'shn', le:'el', nn:'n', pp:'p', tt:'t'
};

// 소리: 글자|소리|대표 단어|입 모양 설명
const LEVELS = [
{ id:'a', name:'초급', goal:'글자 하나의 소리를 알고 짧은 단어를 읽어요', lessons:[
  { t:'첫 네 글자', sounds:['s|s|sun|이를 가볍게 맞대고 바람만 내보내요. ‘스’의 ‘으’는 빼고 “sss”.','a|ae|apple|입을 옆과 아래로 크게 벌려요. ‘애’보다 더 크게.','t|t|ten|혀끝을 윗잇몸에 댔다가 톡 떼요. ‘트’의 ‘으’는 빼요.','p|p|pen|두 입술을 붙였다가 바람을 터뜨려요. 목은 울리지 않아요.'],
    words:'a.t=~에서; s.a.t=앉았다; t.a.p=수도꼭지; p.a.t=토닥이다', sent:'Pat sat.=팻이 앉았어요.' },
  { t:'i와 n', sounds:['i|ih|ink|‘이’와 ‘에’ 사이의 짧은 소리예요. 입에 힘을 빼요.','n|n|net|혀끝을 윗잇몸에 붙인 채 코로 “nnn” 울려요.'],
    words:'i.n=안에; i.t=그것; p.i.n=핀; s.i.t=앉다; n.a.p=낮잠; t.i.p=끝, 팁; p.a.n=프라이팬; t.i.n=깡통', sent:'Sit in it.=그 안에 앉으세요.' },
  { t:'꼭 필요한 작은 단어', key:'w', kind:'sight', sounds:[], note:'아주 짧지만 문장마다 나오는 단어예요. 규칙대로 읽히지 않으니 모양째 익혀요.',
    words:'is=~이다; a=하나의; the=그; I=나; my=나의', sent:'It is my pan.=그것은 내 프라이팬이에요.' },
  { t:'m과 d', sounds:['m|m|map|입술을 꼭 다물고 코로 “mmm” 울려요.','d|d|dog|t와 혀 자리는 같아요. 목을 울려서 소리 내요.'],
    words:'m.a.p=지도; m.a.n=남자; m.a.t=매트; d.a.d=아빠; s.a.d=슬픈; m.a.d=화난; d.i.m=어둑한; d.i.p=살짝 담그다', sent:'Dad is a man.=아빠는 남자예요.' },
  { t:'g와 o', sounds:['g|g|gas|혀 뒤쪽을 입천장에 붙였다 떼며 목을 울려요.','o|aa|on|턱을 내리고 입을 크게 벌려 짧게 ‘아’.'],
    words:'d.o.g=개; p.o.t=냄비; t.o.p=꼭대기; o.n=위에, 켜진; m.o.p=대걸레; g.a.s=가스; d.o.t=점; p.i.g=돼지', sent:'A dog is on top.=개가 꼭대기에 있어요.' },
  { t:'같은 소리 c, k, ck', sounds:['c|k|cat|혀 뒤쪽을 입천장에 댔다가 바람과 함께 떼요.','k|k|kid|c와 똑같은 소리예요. 글자만 달라요.','ck|k|sock|두 글자가 한 소리예요. 단어 끝에 나와요.'],
    words:'c.a.t=고양이; c.a.p=모자; c.a.n=캔; k.i.d=아이; k.i.t=도구 세트; s.i.ck=아픈; p.a.ck=짐을 싸다; s.o.ck=양말', sent:'Pack a cap.=모자를 챙기세요.' },
  { t:'e와 u', sounds:['e|eh|egg|‘에’처럼 짧고 편하게 내요.','u|uh|up|입을 조금만 벌리고 짧게 ‘어’.'],
    words:'p.e.n=펜; t.e.n=열, 10; n.e.t=그물; n.e.ck=목; s.u.n=해; c.u.p=컵; n.u.t=견과; d.u.ck=오리', sent:'Ten nuts in a cup.=컵 안에 견과 열 개.' },
  { t:'r과 h', sounds:['r|r|red|입술을 살짝 오므리고 혀끝은 어디에도 닿지 않게 해요.','h|h|hat|찬 유리에 입김을 불듯 숨만 내요.'],
    words:'r.e.d=빨간; r.u.n=달리다; h.o.t=뜨거운; h.a.t=챙 모자; h.e.n=암탉; h.u.g=껴안다; r.o.ck=바위; r.a.t=쥐', sent:'The red hat is hot.=빨간 모자는 더워요.' },
  { t:'b와 f', sounds:['b|b|bus|두 입술을 붙였다 떼며 목을 울려요.','f|f|fan|윗니를 아랫입술에 살짝 대고 바람을 내보내요. p와 달라요.','ff|f|off|f가 두 번 있어도 소리는 한 번이에요.'],
    words:'b.u.s=버스; b.a.g=가방; b.e.d=침대; b.a.ck=뒤, 등; f.a.n=선풍기; f.u.n=재미; f.o.g=안개; o.ff=꺼진', sent:'The bag is on the bus.=가방이 버스에 있어요.' },
  { t:'l과 겹친 글자', sounds:['l|l|leg|혀끝을 윗잇몸에 꼭 붙이고 ‘을–’ 하듯 울려요. r과 달라요.','ll|l|bell|l이 두 번 있어도 한 소리예요.','ss|s|kiss|s가 두 번 있어도 한 소리예요.'],
    words:'l.e.g=다리; l.i.p=입술; l.o.ck=자물쇠; h.i.ll=언덕; b.e.ll=종; s.e.ll=팔다; k.i.ss=입맞춤; p.a.ss=통과, 이용권', sent:'Sell the big bell.=큰 종을 파세요.' },
  { t:'j, v, w', sounds:['j|j|jam|입술을 내밀고 ‘쥐’ 하듯 목을 울려요.','v|v|van|f와 같은 입 모양에 목을 울려요. b와 달라요.','w|w|web|입술을 동그랗게 모았다가 풀어요.'],
    words:'j.a.m=잼; j.o.b=일, 직업; j.e.t=제트기; v.a.n=승합차; v.e.t=수의사; w.i.n=이기다; w.e.b=거미줄, 웹; w.e.t=젖은', sent:'The van is wet.=승합차가 젖었어요.' },
  { t:'x, y, z, qu', sounds:['x|ks|box|k와 s를 빠르게 이어요. ‘크스’가 아니라 “ks”.','y|y|yes|‘이’에서 시작해 재빨리 다음 소리로 넘어가요.','z|z|zip|s와 같은 입 모양에 목을 울려요. 벌 소리처럼 “zzz”.','qu|kw|quiz|q는 u와 늘 함께 다녀요. k와 w를 이어요.'],
    words:'b.o.x=상자; s.i.x=여섯, 6; f.i.x=고치다; y.e.s=네; y.e.t=아직; z.i.p=지퍼를 잠그다; qu.i.z=퀴즈; qu.i.ck=빠른', sent:'Yes, fix the box.=네, 상자를 고치세요.' },
  { t:'초급 마무리', kind:'review', sounds:[], words:'', sent:'The man ran to the bus.=남자가 버스로 달려갔어요.' }
]},
{ id:'b', name:'중급', goal:'글자가 모여 내는 새 소리와 긴 모음을 읽어요', lessons:[
  { t:'sh와 ch', sounds:['sh|sh|shop|조용히 하라고 “쉿” 할 때의 바람 소리예요.','ch|ch|chip|‘취’ 하고 바람을 짧게 터뜨려요. 목은 울리지 않아요.'],
    words:'sh.o.p=가게; sh.i.p=배; f.i.sh=생선; c.a.sh=현금; ch.i.p=감자칩; ch.e.ck=확인하다; r.i.ch=부유한; l.u.n.ch=점심', sent:'Fish and chips for lunch.=점심은 생선과 감자튀김.' },
  { t:'th와 ng', sounds:['th|th|thin|혀끝을 이 사이로 살짝 내밀고 바람을 내요. s와 달라요.','th|dh|this|같은 자리에서 목을 울려요. this, that의 소리예요.','ng|ng|king|우리말 받침 ‘ㅇ’과 같아요. g를 따로 읽지 않아요.'],
    words:'b.a.th=목욕; th.i.n=얇은; th:dh.i.s=이것; th:dh.a.t=저것; k.i.ng=왕; r.i.ng=반지; s.i.ng=노래하다; b.a.n:ng.k=은행', sent:'This is a bank.=여기는 은행이에요.' },
  { t:'l이 붙는 소리', sounds:[], note:'black을 ‘블랙’처럼 ‘으’를 넣지 말고, b와 l을 바로 붙여요.',
    words:'b.l.a.ck=검은; f.l.a.g=깃발; c.l.o.ck=시계; p.l.u.s=더하기; p.l.a.n=계획; g.l.a.ss=유리, 잔; s.l.i.p=미끄러지다; c.l.u.b=동호회', sent:'The black clock is big.=검은 시계가 커요.' },
  { t:'r이 붙는 소리', sounds:[], note:'‘드레스’가 아니라 d와 r을 한 번에 붙여요. 혀끝은 닿지 않아요.',
    words:'d.r.e.ss=원피스; t.r.i.p=여행; t.r.u.ck=트럭; c.r.a.b=게; g.r.a.ss=잔디; f.r.o.g=개구리; b.r.i.ck=벽돌; d.r.u.m=북', sent:'The trip was fun.=여행이 즐거웠어요.' },
  { t:'s가 앞에, 겹소리가 뒤에', sounds:[], note:'stop은 ‘스톱’ 두 박자가 아니라 한 박자예요.',
    words:'s.t.o.p=멈추다; s.t.e.p=계단, 걸음; s.p.o.t=장소, 점; s.n.a.ck=간식; s.w.i.m=수영하다; h.a.n.d=손; f.a.s.t=빠른; w.e.s.t=서쪽', sent:'Stop and get a snack.=멈춰서 간식을 사요.' },
  { t:'a와 끝의 e', sounds:['a–e|ey|cake|끝의 e는 소리가 없어요. 대신 앞의 a가 자기 이름 ‘에이’로 바뀌어요.'],
    words:'c.a:ey.k.e:_=케이크; n.a:ey.m.e:_=이름; g.a:ey.t.e:_=문, 탑승구; s.a:ey.l.e:_=할인 판매; l.a:ey.t.e:_=늦은; g.a:ey.m.e:_=경기; d.a:ey.t.e:_=날짜; t.a:ey.k.e:_=가져가다', sent:'Take the cake to Gate Ten.=케이크를 10번 탑승구로 가져가세요.' },
  { t:'i와 끝의 e', sounds:['i–e|ay|bike|끝의 e는 조용하고, 앞의 i는 ‘아이’가 돼요.'],
    words:'t.i:ay.m.e:_=시간; b.i:ay.k.e:_=자전거; l.i:ay.n.e:_=줄, 노선; f.i:ay.v.e:_=다섯, 5; n.i:ay.n.e:_=아홉, 9; r.i:ay.d.e:_=타다; w.i:ay.n.e:_=와인; s.i:ay.d.e:_=옆면', sent:'It is time to ride a bike.=자전거 탈 시간이에요.' },
  { t:'o, u와 끝의 e', sounds:['o–e|ow|home|입술을 모으며 ‘오우’. 끝의 e는 조용해요.','u–e|uw|tube|입술을 내밀고 길게 ‘우’. 끝의 e는 조용해요.'],
    words:'h.o:ow.m.e:_=집; n.o:ow.s:z.e:_=코; n.o:ow.t.e:_=메모; r.o:ow.p.e:_=밧줄; s.t.o:ow.n.e:_=돌; t.u:uw.b.e:_=튜브, 관; r.u:uw.l.e:_=규칙; c.u:yuw.t.e:_=귀여운', sent:'I sent a note home.=집에 메모를 보냈어요.' },
  { t:'ee와 ea', sounds:['ee|iy|tree|입꼬리를 옆으로 당기고 길게 ‘이–’.','ea|iy|tea|ee와 같은 소리예요.'],
    words:'t.r.ee=나무; s.ee=보다; w.ee.k=일주일; g.r.ee.n=초록색; t.ea=차; s.ea=바다; m.ea.t=고기; r.ea.d=읽다', sent:'I see a green tree.=초록 나무가 보여요.' },
  { t:'ai와 ay', sounds:['ai|ey|rain|‘에이’. 주로 단어 가운데에 와요.','ay|ey|day|같은 ‘에이’. 주로 단어 끝에 와요.'],
    words:'r.ai.n=비; t.r.ai.n=기차; m.ai.l=우편; w.ai.t=기다리다; d.ay=날, 하루; p.ay=돈을 내다; w.ay=길; p.l.ay=놀다', sent:'Wait for the train.=기차를 기다리세요.' },
  { t:'oa와 ow', sounds:['oa|ow|boat|‘오우’. 주로 단어 가운데에 와요.','ow|ow|snow|같은 ‘오우’. 주로 단어 끝에 와요.'],
    words:'b.oa.t=배; c.oa.t=외투; r.oa.d=도로; s.oa.p=비누; s.n.ow:ow=눈; s.l.ow:ow=느린; l.ow:ow=낮은; r.ow:ow=줄, 열', sent:'Go slow on the snow.=눈 위에서는 천천히 가세요.' },
  { t:'통째로 익히는 단어 1', kind:'sight', sounds:[], note:'규칙대로 읽히지 않지만 아주 자주 나와요. 모양째 눈에 익혀요.',
    words:'to=~로; what=무엇; you=당신; are=~이다(여럿, 당신); was=~였다; have=가지고 있다; of=~의; said=말했다', sent:'You have the ticket.=당신이 표를 가지고 있어요.' },
  { t:'중급 마무리', kind:'review', sounds:[], words:'', sent:'Wait at the shop by the sea.=바닷가 가게에서 기다리세요.' }
]},
{ id:'c', name:'고급', goal:'여행과 책에서 만나는 긴 단어까지 읽어요', lessons:[
  { t:'oo의 두 소리', sounds:['oo|uw|moon|입술을 내밀고 길게 ‘우–’.','oo|uu|book|힘을 빼고 짧게 ‘우’. 글자는 같지만 소리가 짧아요.'],
    words:'f.oo.d=음식; r.oo.m=방; p.oo.l=수영장; m.oo.n=달; b.oo:uu.k=책; c.oo:uu.k=요리하다; l.oo:uu.k=보다; f.oo:uu.t=발', sent:'Look at the moon.=달을 보세요.' },
  { t:'ou와 ow', sounds:['ou|aw|out|입을 크게 열었다가 오므리며 ‘아우’.','ow|aw|cow|같은 ‘아우’. snow의 ow와는 달라요. 단어마다 익혀요.'],
    words:'ou.t=밖으로; h.ou.s.e:_=집; c.l.ou.d=구름; s.ou.th=남쪽; t.ow:aw.n=마을; d.ow:aw.n=아래로; b.r.ow:aw.n=갈색; c.ow:aw=소', sent:'Go down to the town.=마을로 내려가세요.' },
  { t:'oi, oy, aw', sounds:['oi|oy|coin|‘오이’를 한 번에 이어요. 단어 가운데에 와요.','oy|oy|boy|같은 ‘오이’. 단어 끝에 와요.','aw|ao|saw|턱을 내리고 입술을 둥글게 ‘오’와 ‘아’ 사이로.'],
    words:'c.oi.n=동전; oi.l=기름; b.oi.l=끓이다; b.oy=소년; t.oy=장난감; s.aw=보았다; d.r.aw=그리다; l.aw=법', sent:'The boy saw a coin.=소년이 동전을 보았어요.' },
  { t:'ar와 or', sounds:['ar|ar|car|입을 크게 ‘아’ 한 뒤 혀를 뒤로 당겨요.','or|or|fork|입술을 둥글게 ‘오’ 한 뒤 혀를 뒤로 당겨요.'],
    words:'c.ar=자동차; p.ar.k=공원; s.t.ar=별; f.ar.m=농장; f.or.k=포크; c.or.n=옥수수; p.or.t=항구; s.p.or.t=운동', sent:'Park the car at the port.=항구에 차를 세우세요.' },
  { t:'er, ir, ur', sounds:['er|er|her|혀를 뒤로 말듯 당기며 ‘얼’. 혀끝은 닿지 않아요.','ir|er|bird|er과 같은 소리예요.','ur|er|turn|역시 같은 소리예요. 글자 셋, 소리 하나.'],
    words:'d.i.nn.er=저녁 식사; w.i.n.t.er=겨울; s.i.s.t.er=자매; b.ir.d=새; g.ir.l=소녀; f.ir.s.t=첫 번째; t.ur.n=돌다; n.ur.s.e:_=간호사', sent:'Turn at the first street.=첫 번째 길에서 도세요.' },
  { t:'igh와 끝의 y', sounds:['igh|ay|night|gh는 조용해요. ‘아이’로 읽어요.','y|ay|sky|짧은 단어 끝의 y는 ‘아이’.','y|iy|happy|긴 단어 끝의 y는 ‘이’.'],
    words:'n.igh.t=밤; l.igh.t=빛, 전등; r.igh.t=오른쪽; h.igh=높은; s.k.y:ay=하늘; f.l.y:ay=날다; d.r.y:ay=마른; h.a.pp.y:iy=행복한', sent:'Turn right at the light.=신호등에서 오른쪽으로 도세요.' },
  { t:'부드러운 c와 g', sounds:['c|s|city|c 뒤에 e, i, y가 오면 s 소리가 돼요.','g|j|page|g 뒤에 e, i, y가 오면 j 소리가 될 때가 많아요.'],
    words:'c:s.i.t.y:iy=도시; i:ay.c:s.e:_=얼음; r.i:ay.c:s.e:_=쌀, 밥; f.a:ey.c:s.e:_=얼굴; p.r.i:ay.c:s.e:_=가격; p.a:ey.g:j.e:_=쪽, 페이지; a:ey.g:j.e:_=나이; s.t.a:ey.g:j.e:_=무대', sent:'What is the price of rice?=쌀 가격이 얼마예요?' },
  { t:'숨은 글자와 ph, wh', sounds:['kn|n|knee|k는 조용해요. n만 읽어요.','wr|r|write|w는 조용해요. r만 읽어요.','ph|f|phone|두 글자가 f 소리를 내요.','wh|w|white|w처럼 읽어요.'],
    words:'kn.ee=무릎; kn.ow:ow=알다; wr.i:ay.t.e:_=쓰다; wr.o:ao.ng=틀린; ph.o:ow.n.e:_=전화기; ph.o:ow.t.o:ow=사진; wh.i:ay.t.e:_=하얀; wh.e.n=언제', sent:'Write down the phone number.=전화번호를 적으세요.' },
  { t:'-tion과 -le', sounds:['tion|shn|station|통째로 ‘션’. 안내문에 아주 많이 나와요.','le|el|table|끝에서 가볍게 ‘을’. 혀끝을 윗잇몸에 붙여요.'],
    words:'s.t.a:ey.tion=역; n.a:ey.tion=국가; a.c.tion=행동; t.a:ey.b.le=탁자; a.pp.le=사과; l.i.tt.le=작은; b.o.tt.le=병; m.i.dd:d.le=가운데', sent:'The station is on the left.=역은 왼쪽에 있어요.' },
  { t:'긴 단어 나눠 읽기', kind:'syl', sounds:[], note:'긴 단어도 겁내지 마세요. 소리 덩어리로 나누면 짧은 단어 두 개예요.',
    words:'sun:~sʌn.set:~sɛt=해넘이; pic:~pɪk.nic:~nɪk=소풍; tick:~tɪk.et:~ɪt=표; ho:~hoʊ.tel:~tɛl=호텔; cof:~kɔf.fee:~fi=커피; doc:~dɑk.tor:~tɝ=의사; air:~ɛɹ.port:~pɔɹt=공항; pass:~pæs.port:~pɔɹt=여권', sent:'My passport is at the hotel.=제 여권은 호텔에 있어요.' },
  { t:'통째로 익히는 단어 2', kind:'sight', sounds:[], note:'여행과 책에서 자주 만나는, 규칙을 벗어난 단어예요.',
    words:'one=하나, 1; two=둘, 2; where=어디; there=거기; water=물; people=사람들; friend=친구; please=부탁합니다', sent:'Two waters, please.=물 두 잔 주세요.' },
  { t:'고급 마무리', kind:'review', sounds:[], words:'', sent:'I can read this book.=나는 이 책을 읽을 수 있어요.' }
]}];

// 간판: 글자|뜻|읽는 요령|모양(색)
const SIGNS = [
 ['거리에서',[['STOP','멈춤','st를 한 번에 붙이고 짧은 o','red'],['BUS STOP','버스 정류장','짧은 u, 짧은 o','blue'],['TAXI','택시','x는 “ks”','yellow'],['PARKING','주차장','ar은 혀를 뒤로, 끝은 ng','blue'],['BANK','은행','n이 k 앞에서 ‘ㅇ’ 받침처럼','green'],['POLICE','경찰','끝의 ce는 s 소리','blue']]],
 ['가게에서',[['OPEN','영업 중','o가 자기 이름 ‘오우’','green'],['CLOSED','영업 끝','끝의 ed는 d만','red'],['PUSH','미세요','u가 짧은 ‘우’. 예외 단어예요','ink'],['PULL','당기세요','PUSH와 헷갈리지 않게 끝을 보세요','ink'],['SALE','할인 판매','끝의 e는 조용, a는 ‘에이’','red'],['CAFE','카페','외국에서 온 말. 끝을 ‘에이’로','ink']]],
 ['공항과 역에서',[['GATE','탑승구','끝의 e는 조용, a는 ‘에이’','yellow'],['TICKETS','표','ck는 한 소리','blue'],['ARRIVALS','도착','rr은 한 번, i는 ‘아이’','yellow'],['DEPARTURES','출발','가운데 ar을 힘주어','yellow'],['PASSPORT','여권','pass와 port로 나눠요','blue'],['INFORMATION','안내','끝의 tion은 ‘션’','blue']]],
 ['건물 안에서',[['EXIT','나가는 곳','x가 있는 두 덩어리 단어','green'],['ENTRANCE','들어가는 곳','끝의 ce는 s 소리','green'],['TOILET','화장실','oi는 ‘오이’','blue'],['ELEVATOR','승강기','끝의 or은 약하게','ink'],['HOTEL','호텔','뒤쪽 tel을 힘주어','ink'],['NO SMOKING','금연','o는 ‘오우’, 끝은 ng','red']]],
 ['꼭 알아둘 간판',[['RESTROOM','화장실','rest와 room으로 나눠요','ink'],['SUBWAY','지하철','sub와 way로 나눠요','green'],['EMERGENCY','비상, 응급','g는 ‘ㅈ’, 가운데 er을 힘주어','red'],['DANGER','위험','a는 ‘에이’, g는 ‘ㅈ’','red'],['CAUTION','주의','au는 ‘오’, 끝의 tion은 ‘션’','yellow'],['NO ENTRY','들어가지 마세요','끝의 y는 ‘이’','red']]]
];


// 단어 그림
const PIC = {};
`map🗺️ man👨 sad😢 mad😠 dog🐶 pot🍲 top🔝 pig🐷 cat🐱 cap🧢 can🥫 kid🧒 kit🧰 sick🤒 pack🧳 sock🧦 pen🖊️ ten🔟 net🥅 sun☀️ cup🥤 nut🥜 duck🦆 red🔴 run🏃 hot🥵 hat👒 hen🐔 hug🤗 rat🐀 bus🚌 bag👜 bed🛏️ fog🌫️ fun🎉 leg🦵 lip👄 lock🔒 hill⛰️ bell🔔 kiss💋 job💼 jet✈️ van🚐 web🕸️ win🏆 box📦 six6️⃣ fix🔧 yes🙆 quiz❓ quick⚡ shop🏪 ship🚢 fish🐟 cash💵 chip🍟 check✅ rich🤑 lunch🍱 bath🛁 king🤴 ring💍 sing🎤 bank🏦 flag🚩 clock⏰ plus➕ glass🥛 black⚫ dress👗 truck🚚 crab🦀 grass🌿 frog🐸 brick🧱 drum🥁 trip🏝️ stop🛑 step👣 spot📍 snack🍪 swim🏊 hand✋ fast💨 cake🍰 name📛 gate🚪 sale🏷️ game🎮 date📅 time⌚ bike🚲 five5️⃣ nine9️⃣ ride🏇 wine🍷 home🏡 nose👃 note📝 rule📏 cute🥰 tree🌳 see👀 week🗓️ green🟢 tea🍵 sea🌊 meat🥩 read📖 rain🌧️ train🚆 mail✉️ wait⏳ pay💳 boat⛵ coat🧥 road🛣️ soap🧼 snow❄️ slow🐌 food🍽️ room🛋️ moon🌙 book📚 cook👩‍🍳 look🔍 foot🦶 house🏠 cloud☁️ town🏘️ down⬇️ brown🟤 cow🐮 oil🛢️ boil♨️ boy👦 toy🧸 draw🎨 law⚖️ car🚗 park🏞️ star⭐ farm🚜 fork🍴 corn🌽 port⚓ sport🏅 dinner🍛 winter⛄ sister👭 bird🐦 girl👧 first🥇 turn↩️ nurse👩‍⚕️ night🌃 light💡 right➡️ fly🦋 happy😊 city🏙️ ice🧊 rice🍚 face🙂 price💲 page📄 stage🎭 write✍️ phone📱 photo📷 white⚪ wrong❌ station🚉 apple🍎 bottle🍼 sunset🌇 picnic🧺 ticket🎫 hotel🏨 coffee☕ doctor👨‍⚕️ airport🛫 passport🛂 one1️⃣ two2️⃣ water💧 people👥 please🙏 ball⚽ egg🥚 goat🐐 ink🖋️ lion🦁 octopus🐙 queen👸 turtle🐢 umbrella☂️ fox🦊 yo-yo🪀 zebra🦓`
  .split(' ').forEach(x => { const m = x.match(/^([a-z-]+)(.+)$/); PIC[m[1]] = m[2]; });

// 알파벳: 글자|소리|단어|뜻
const ABC = 'a|ae|apple|사과 b|b|ball|공 c|k|cat|고양이 d|d|dog|개 e|eh|egg|달걀 f|f|fish|물고기 g|g|goat|염소 h|h|hat|모자 i|ih|ink|잉크 j|j|jet|제트기 k|k|king|왕 l|l|lion|사자 m|m|moon|달 n|n|net|그물 o|aa|octopus|문어 p|p|pig|돼지 q|kw|queen|여왕 r|r|rain|비 s|s|sun|해 t|t|turtle|거북 u|uh|umbrella|우산 v|v|van|승합차 w|w|web|거미줄 x|ks|fox|여우 y|y|yo-yo|요요 z|z|zebra|얼룩말'
  .split(' ').map(x => { const [g, p, key, ko] = x.split('|'); return { g, p, key, ko }; });

const parseWord = s => {
  const [body, ko] = s.trim().split('=');
  const segs = body.split('.').map(x => { const [g, p] = x.split(':'); return { g, p: p || DEFAULT[g] || g }; });
  return { w: segs.map(x => x.g).join(''), ko, segs };
};
const parseLesson = l => {
  const o = { t: l.t, key: l.key, kind: l.kind || 'normal', note: l.note };
  o.sounds = l.sounds.map(x => { const [g, p, key, tip] = x.split('|'); return { g, p, key, tip }; });
  o.words = l.words ? l.words.split(';').map(parseWord) : [];
  [o.sent, o.sentKo] = l.sent.split('=');
  return o;
};
const [LA, LB, LC] = LEVELS.map(L => L.lessons.map(parseLesson));
const TIPS = {}; [...LA, ...LB, ...LC].forEach(l => l.sounds.forEach(s => TIPS[s.p] ??= s.tip));
ABC.forEach(a => a.tip = TIPS[a.p]);
const rev = (t, sent, sentKo) => ({ t, kind: 'review', sounds: [], words: [], sent, sentKo });

const MODULES = [
  { id: 1, name: '알파벳 숲', sub: '스물여섯 글자의 이름과 소리', icon: '🌳', level: '입문', color: '#dff5e8', src: [
    ...[[0, 4], [4, 8], [8, 12], [12, 16], [16, 20], [20, 23], [23, 26]].map(([a, b]) => ({ t: ABC.slice(a, b).map(x => x.g.toUpperCase()).join(' '), kind: 'abc', letters: ABC.slice(a, b), sounds: [], words: [] })),
    { t: '알파벳 총정리', kind: 'abcrev', letters: ABC, sounds: [], words: [] }] },
  { id: 2, name: '단어 조립 공방', sub: '소리를 합쳐 짧은 단어 읽기', icon: '🧰', level: '기초', color: '#ffeedd', src: LA },
  { id: 3, name: '소리 짝꿍 마을', sub: 'sh, ch, th와 붙여 읽는 자음', icon: '🦁', level: '기초', color: '#fff4cf', src: [...LB.slice(0, 5), rev('짝꿍 마을 총정리', 'The king has a big ship.', '왕에게 큰 배가 있어요.')] },
  { id: 4, name: '모음 꽃밭', sub: 'cake, tree, rain의 긴 모음', icon: '🌷', level: '중급', color: '#ffe4ec', src: LB.slice(5) },
  { id: 5, name: '소리 바다', sub: 'moon, car, night의 새로운 모음', icon: '🐳', level: '중급', color: '#dcefff', src: [...LC.slice(0, 6), rev('소리 바다 총정리', 'The bird is in the park.', '새가 공원에 있어요.')] },
  { id: 6, name: '긴 단어 도시', sub: '여행과 책에서 만나는 긴 단어', icon: '🏙️', level: '고급', color: '#ebe4ff', src: LC.slice(6) }
];
// 한 번에 5분 안팎이 되도록, 단어가 많은 과는 둘로 나눔
const LESSONS = [];
MODULES.forEach(M => {
  M.lessons = [];
  const first = LESSONS.length; let c = 0;
  M.src.forEach(l => {
    const k = l.key ?? c++; // 나중에 끼워 넣은 레슨은 key를 써서 다른 레슨의 번호와 기록이 밀리지 않게 함
    const parts = l.words.length > 5 ? [
      { ...l, part: 1, words: l.words.slice(0, 4), sent: null },
      { ...l, part: 2, words: l.words.slice(4), intro: false }] : [{ ...l }];
    parts.forEach(p => {
      p.n = LESSONS.length; p.id = `${M.id}-${k}-${p.part || 0}`; p.m = M; p.no = M.lessons.length + 1;
      if (p.kind === 'review') p.pool = LESSONS.slice(first).flatMap(x => x.words);
      LESSONS.push(p); M.lessons.push(p);
    });
  });
});
/* ---------- 한글로 시작하는 영어 읽기: 첫 화면의 기본 과정 ---------- */
// 소리 → 가장 가까운 한글. *가 붙으면 한글과 꽤 다른 소리
const HAN = { s:'ㅅ', ae:'애', t:'ㅌ', p:'ㅍ', ih:'이', n:'ㄴ', m:'ㅁ', d:'ㄷ', g:'ㄱ', aa:'아', k:'ㅋ', eh:'에', uh:'어', r:'ㄹ*', h:'ㅎ', b:'ㅂ', f:'ㅍ*', l:'ㄹ', j:'ㅈ', v:'ㅂ*', w:'우', ks:'ㅋㅅ', y:'이', z:'ㅈ*', kw:'쿠',
  sh:'쉬', ch:'ㅊ', th:'ㅆ*', dh:'ㄷ*', ng:'ㅇ', ey:'에이', ay:'아이', ow:'오우', uw:'우–', yuw:'유', iy:'이–', uu:'우', aw:'아우', oy:'오이', ao:'오', ar:'아(r)', or:'오(r)', er:'어(r)', shn:'션', el:'을', _:'쉿' };
const JAMO = { ㅅ:'시옷', ㅌ:'티읕', ㅍ:'피읖', ㄴ:'니은', ㅁ:'미음', ㄷ:'디귿', ㄱ:'기역', ㅋ:'키읔', ㄹ:'리을', ㅎ:'히읗', ㅂ:'비읍', ㅈ:'지읒', ㅊ:'치읓', ㅆ:'쌍시옷', ㅇ:'이응 받침', ㅋㅅ:'키읔 시옷' };
const NAMES = Object.fromEntries('에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 지'.split(' ').map((n, i) => [ABC[i].g, n]));
const BY = {}; LESSONS.forEach(l => l.words.forEach(w => BY[w.w] ??= w));
const HSTEPS = [
  { name: '글자 짝꿍', sub: '알파벳을 한글 소리와 짝짓기', icon: '🤝', color: '#dff5e8', src: [
    { t: '버스와 고양이', letters: 'b u s c a t', words: 'bus=버스 cat=캣 sat=샛' },
    { t: '컵과 지도', letters: 'p m n', words: 'cup=컵 map=맵 man=맨 nut=넛' },
    { t: '펜과 침대', letters: 'h o e d', words: 'hot=핫 top=탑 pen=펜 ten=텐 bed=베드' },
    { t: '가방과 빨강', letters: 'g i k r l', words: 'bag=백 pig=피그 red=레드 lip=립 kid=키드' },
    { t: '선풍기와 제트기', letters: 'f v j w', words: 'fan=팬 van=밴 jet=제트 web=웹' },
    { t: '한 박자로 읽기', key: 'b', kind: 'beat', words: 'bus=버스 bed=베드 red=레드 jet=제트 stop=스탑' },
    { t: '상자와 퀴즈', letters: 'x y z q', words: 'box=박스 six=식스 yes=예스 quiz=퀴즈' },
    { t: '이름으로 읽는 말', kind: 'abbr', abbr: 'TV=텔레비전 ATM=현금 인출기 PC=컴퓨터 KTX=고속 열차 VIP=귀한 손님 SOS=구조 요청' }] },
  { name: '묶음 규칙', sub: '붙어 다니는 글자를 한 번에 읽기', icon: '🧲', color: '#ffeedd', src: [
    { t: 'sh, ch, ck', rules: 'sh|sh|ship|두 글자가 한 소리예요. 조용히 하라는 ‘쉬’!;ch|ch|chip|두 글자가 한 소리. 치즈의 ‘ㅊ’이에요.;ck|k|duck|c와 k가 나란히 있어도 ‘ㅋ’ 한 번만 읽어요.', words: 'shop=샵 ship=쉽 fish=피시 chip=칩 lunch=런치 duck=덕' },
    { t: 'ng와 th', rules: 'ng|ng|king|받침 ‘ㅇ’과 같아요. 킹, 링, 싱.;th|th|bath|혀끝을 이 사이에 살짝 물고 ‘쓰’ 해요. 한글에 없는 소리예요.', words: 'king=킹 ring=링 sing=싱 bank=뱅크 bath=배스' },
    { t: '끝의 e는 조용 (1)', rules: 'a–e|ey|cake|끝의 e는 소리가 없어요. 대신 앞의 a가 ‘에이’로 바뀌어요.', words: 'cake=케이크 name=네임 gate=게이트 sale=세일 game=게임 date=데이트' },
    { t: '끝의 e는 조용 (2)', rules: 'i–e|ay|bike|끝의 e는 조용. 앞의 i가 ‘아이’로 바뀌어요.;o–e|ow|home|앞의 o는 ‘오우’가 돼요. 우리말로는 흔히 ‘오’로 적어요.', words: 'time=타임 bike=바이크 five=파이브 wine=와인 home=홈 note=노트' },
    { t: 'ee와 ea', rules: 'ee|iy|tree|e가 둘이면 길게 ‘이–’.;ea|iy|tea|글자는 달라도 똑같이 길게 ‘이–’예요.', words: 'tree=트리 green=그린 week=위크 tea=티 sea=시 meat=미트' },
    { t: 'ai, ay, oa, ow', rules: 'ai|ey|rain|a와 i가 만나면 ‘에이’.;ay|ey|pay|단어 끝에서는 ay로 써요. 소리는 똑같이 ‘에이’.;oa|ow|boat|‘오우’로 읽어요. 우리말로는 흔히 ‘오’로 적어요.;ow|ow|snow|이것도 ‘오우’. snow의 끝소리예요.', words: 'rain=레인 train=트레인 pay=페이 boat=보트 coat=코트 snow=스노우' },
    { t: 'oo', rules: 'oo|uw|moon|o가 둘이면 ‘우’. 입술을 동그랗게 내밀어요.;oo|uu|book|book처럼 짧게 ‘우’ 할 때도 있어요.', words: 'food=푸드 room=룸 moon=문 book=북 cook=쿡' },
    { t: 'ou, ow, oy', rules: 'ou|aw|house|‘아우’로 읽어요.;ow|aw|down|snow에서는 ‘오우’였지만 여기서는 ‘아우’예요.;oy|oy|toy|글자 그대로 ‘오이’.', words: 'house=하우스 cloud=클라우드 down=다운 town=타운 toy=토이 boy=보이' },
    { t: 'ar, or, er', rules: 'ar|ar|car|‘아’ 하면서 혀를 뒤로 당겨요.;or|or|fork|‘오’ 하면서 혀를 뒤로 당겨요.;er|er|dinner|‘어’ 하면서 혀를 뒤로. 단어 끝에 자주 나와요.', words: 'car=카 park=파크 star=스타 fork=포크 sport=스포트 dinner=디너' },
    { t: 'ir, ur, igh', rules: 'ir|er|girl|er과 같은 소리, ‘어’ 하면서 혀를 뒤로.;ur|er|nurse|이것도 같은 소리예요. er, ir, ur 셋이 똑같아요.;igh|ay|night|세 글자가 ‘아이’. gh는 소리가 없어요.', words: 'girl=걸 first=퍼스트 nurse=너스 night=나이트 light=라이트' },
    { t: 'c가 ㅅ, g가 ㅈ', rules: 'c|s|ice|c 뒤에 e, i, y가 오면 ‘ㅅ’으로 바뀌어요.;g|j|page|g 뒤에 e가 오면 ‘ㅈ’으로 바뀔 때가 많아요.', words: 'city=시티 ice=아이스 rice=라이스 face=페이스 page=페이지 stage=스테이지' },
    { t: '-tion, -le, ph', rules: 'tion|shn|station|네 글자를 통째로 ‘션’. 안내문에 아주 많아요.;le|el|apple|단어 끝에서 가볍게 ‘을’.;ph|f|phone|두 글자가 f 소리예요.', words: 'station=스테이션 apple=애플 table=테이블 phone=폰 photo=포토' }] },
  { name: '간판 읽기', sub: '거리, 가게, 공항에서 바로 써먹기', icon: '🪧', color: '#dcefff', src: [0, 1, 2, 3, 4].map(i => ({ t: SIGNS[i][0], key: i > 3 ? 's' : undefined, kind: 'hsign', signs: SIGNS[i][1].map((s, j) => ({ t: s[0], ko: s[1], tip: s[2], c: s[3], id: i + '_' + j })) })) },
  { name: '원어민처럼', sub: '한글과 다른 소리 다듬기', icon: '🎙️', color: '#ffe4ec', src: [
    { t: '한글에 없는 소리', kind: 'native', sounds: 'f v r l th', pairs: 'pan fan,light right', say: 'fan van right light bath' }] }
];
const SIGNKO = '스탑,버스 스탑,택시,파킹,뱅크,폴리스|오픈,클로즈드,푸시,풀,세일,카페|게이트,티켓츠,어라이벌즈,디파처스,패스포트,인포메이션|엑시트,엔트런스,토일렛,엘리베이터,호텔,노 스모킹|레스트룸,서브웨이,이머전시,데인저,코션,노 엔트리'.split('|').map(x => x.split(','));
const HWORDS = {}, BRIDGE = []; let hc = 0;
HSTEPS.forEach((M, i) => {
  M.id = i + 1;
  M.lessons = M.src.map(l => {
    const o = { ...l, h: 1, kind: l.kind || 'han', m: M, n: BRIDGE.length, id: 'h-' + (l.key ?? ++hc) };
    if (l.words) o.words = l.words.split(' ').map(x => { const [w, han] = x.split('='); if (!BY[w]) throw Error('없는 단어 ' + w); BY[w].han = han; return HWORDS[w] = BY[w]; }); else o.words = [];
    if (l.letters) o.letters = l.letters.split(' ').map(g => ABC.find(a => a.g === g));
    if (l.rules) o.rules = l.rules.split(';').map(x => { const [g, p, key, tip] = x.split('|'); return { g, p, key, tip }; });
    if (l.abbr) o.abbr = l.abbr.match(/[A-Z]+=[^A-Z]+/g).map(x => { const [w, ko] = x.trim().split('='); return { w, ko, han: [...w].map(c => NAMES[c.toLowerCase()]).join('') }; });
    if (l.signs) o.signs.forEach(s => { const [a, b] = s.id.split('_'); s.han = SIGNKO[a][b]; });
    BRIDGE.push(o); return o;
  });
});
if (typeof module !== 'undefined') module.exports = { PHONES, MODULES, LESSONS, SIGNS, ABC, PIC, HAN, JAMO, NAMES, HSTEPS, BRIDGE };
