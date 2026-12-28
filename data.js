const SEED = [];
const GROUPS = {
"背中":["ラットプルダウン","バーティカルロー","シーテッドロー","ローワーバック","バックエクステンション"],
"胸・肩":["ペクトラル","デルトイド","チェストプレス","デュアルマルチプレス","マルチプレス","マルチプレス（フラット）","インクラインプレス","ショルダープレス","ベンチプレス"],
"腕":["アームカール","トライセプスプレスダウン"],
"脚":["シーテッドレッグプレス","レッグエクステンション","レッグカール","シーテッドレッグカール","アブダクション","アダクション"],
"体幹":["アブドミナル","ロータリートーソ","腹筋ベンチ"],
"有酸素":["サイクル","階段"],"その他":["メモ"]};

// Short, machine-agnostic form notes. The equipment placard takes precedence.
const GUIDE_SOURCES = {
  general:["Mayo Clinic：筋トレの基本","https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842"],
  ace:["ACE：エクササイズ解説","https://www.acefitness.org/resources/everyone/exercise-library/experience/beginner/?page=5"],
  leg:["ACE：レッグプレス","https://www.acefitness.org/resources/everyone/exercise-library/154/seated-leg-press/"],
  chest:["ACE：チェストプレス","https://www.acefitness.org/resources/everyone/exercise-library/188/seated-chest-press/"],
  upper:["Northwestern University：マシンガイド","https://nurecreation.com/sports/2015/8/12/equipmentguide.aspx"],
  machine:["Wabash College：マシンガイド","https://sports.wabash.edu/sports/2019/7/7/equipment-guide.aspx"],
  gymna:["Gymna：器具の使用例","https://gymna.com/sites/default/files/datasheets/803.415%20Brochure%20W-Move%20Onyx_EN.lr__5.pdf"],
  bench:["Princeton University：ベンチプレスのフォーム","https://campusrec.princeton.edu/fitness-wellness/personal-training/ask-experts"],
  bike:["HSS：エアロバイクの調整","https://www.hss.edu/health-library/move-better/set-up-exercise-bike"],
  stairs:["Special Olympics：階段マシンの使い方","https://specialolympicspa.org/media/attachments/2024/01/19/unified-fitness-with-machines_mobile.pdf#page=31"],
  curl:["ACE：シーテッド・クランチ","https://www.acefitness.org/resources/everyone/exercise-library/291/seated-crunch/"],
  safety:["Columbia University：ウェイトトレーニングの安全","https://www.columbia.edu/cu/cuathletics/training/Safety/weightsaf.html"]
};
const EXERCISE_GUIDES = {
  "ラットプルダウン": {
    target:"広背筋・上腕二頭筋", setup:"太ももパッドを体に合わせ、足を床につける。上体を安定させ、バーを握る。",
    form:"肩をすくめず、肘を下に引く意識でバーを胸の上部へ。戻すときもゆっくり。",
    caution:"首の後ろに引かない。大きく後ろに倒れたり、腰を反らせて引かない。", sources:["ace"]
  },
  "バーティカルロー": {
    target:"広背筋・僧帽筋・肩甲骨周辺", setup:"胸パッドがある機種は胸が安定する高さと距離に調整。",
    form:"上体を固定して肘を後ろへ引く。引いた位置で肩甲骨を寄せ、戻りもコントロール。",
    caution:"肩をすくめない。反動や腰の伸展で引かず、腕を無理に後ろまで引かない。", sources:["upper"]
  },
  "シーテッドロー": {
    target:"広背筋・僧帽筋・上腕二頭筋", setup:"足台に足を置き、膝を軽く曲げて背筋を自然な位置に。",
    form:"握り手に応じて腹部〜胸の方向へ肘を引く。体を前後に揺らさず戻す。",
    caution:"腰を丸める、反らせる、体重で引く動きは避ける。", sources:["upper","ace"]
  },
  "ローワーバック": {
    target:"脊柱起立筋など背面", setup:"背中パッドの位置や開始角度を説明板に合わせ、腰・足を安定させる。",
    form:"軽い負荷でゆっくり体幹を伸ばし、楽に保てる姿勢まで。戻りも制御する。",
    caution:"腰を反らしすぎない。腰や背中の痛みが出たら中止。", sources:["general","machine"]
  },
  "バックエクステンション": {
    target:"背部・臀部・ハムストリングス", setup:"台の種類に応じてパッドを調整。傾斜ベンチ型なら股関節が曲げられる位置で足を固定。",
    form:"傾斜ベンチ型は股関節から動き、上体が脚とほぼ一直線になる位置まで。座位型は機器の指示に従う。",
    caution:"上体を勢いよく起こしたり、一直線を越えて腰を反らしたりしない。", sources:["general","machine"]
  },
  "ペクトラル": {
    target:"大胸筋（フライの場合）", setup:"胸のフライモードであることを確認し、腕・パッドが肩に無理のない高さになるよう調整。",
    form:"肘を軽く曲げて安定させ、胸の前で腕を合わせる。戻りも丁寧に。",
    caution:"肩より後ろへ無理に腕を広げない。肩が前に抜けたり、すくんだりしない。", sources:["gymna","upper"]
  },
  "デルトイド": {
    target:"三角筋（機種・動作により中部／後部）", setup:"サイドレイズ型かリアデルト型か確認し、腕のパッドと座席を調整。",
    form:"肩をすくめず、サイド型は肘を横へ、リア型は腕を外側へゆっくり広げる。",
    caution:"肩が痛む角度まで上げない。腰や首を振って反動をつけない。機種の説明を優先。", sources:["upper","ace"]
  },
  "チェストプレス": {
    target:"大胸筋・上腕三頭筋・三角筋前部", setup:"ハンドルの高さを胸の中ほどに合わせ、足と背中を支持面に安定させる。",
    form:"手首を前腕の延長に保ち、肩をすくめず前に押す。戻すときも負荷を制御。",
    caution:"腰を大きく反らせない。肘を勢いよく伸ばし切らず、深く戻しすぎない。", sources:["chest"]
  },
  "デュアルマルチプレス": {
    target:"胸・肩・上腕三頭筋（設定による）", setup:"胸用・肩用の設定とロックを確認。胸用なら胸、肩用なら肩付近で握れる高さに調整。",
    form:"背中と足で体を固定し、手首をまっすぐ保ち、設定に沿った方向に押す。",
    caution:"角度を変えたら以前の負荷をそのまま使わず軽めから。腰を反らせて押し上げない。", sources:["chest","upper"]
  },
  "マルチプレス": {
    target:"胸・肩・上腕三頭筋（角度による）", setup:"フラット・インクライン・肩用のモードを確認。座席と開始位置を合わせ、固定を確認。",
    form:"足と背中を安定させ、無理なく押せる軌道でゆっくり動かす。",
    caution:"角度で負荷感が変わる。無理な深さ、肩の痛み、大きな反り腰は避ける。", sources:["chest","upper"]
  },
  "マルチプレス（フラット）": {
    target:"大胸筋・上腕三頭筋", setup:"フラット設定を固定し、グリップが胸の高さに来るように合わせる。",
    form:"足と背中を安定させ、手首が折れないように前方へ押す。",
    caution:"肘を強くロックしない。肩が前に出るほど深く戻さず、腰を反らせない。", sources:["chest","upper"]
  },
  "インクラインプレス": {
    target:"大胸筋上部・三角筋前部・上腕三頭筋", setup:"傾斜と座席を固定し、ハンドルを上胸付近に合わせる。",
    form:"背中をパッドに安定させ、斜め上に押す。戻すときも肩がすくまないように。",
    caution:"手首を反らせすぎない。肩に違和感のある深さを避ける。", sources:["chest","ace"]
  },
  "ショルダープレス": {
    target:"三角筋・上腕三頭筋", setup:"ハンドルが肩付近に来るよう座席を合わせ、足を床につける。",
    form:"肘を少し前に向け、手首を安定させたまま上に押す。",
    caution:"腰を反らせて代償しない。無理に深く下げたり肘を勢いよくロックしたりしない。", sources:["upper","ace"]
  },
  "ベンチプレス": {
    target:"大胸筋・上腕三頭筋・三角筋前部", setup:"バーベル型ならセーフティを適切な高さに設定し、補助者を確保。足を床につけ、頭・背中・臀部を安定。",
    form:"親指も回してバーを握る。手首を安定させ、胸の方向へ制御して下ろし、跳ね返さず押す。",
    caution:"一人で限界まで挙げない。補助やセーフティなしで重い負荷を扱わない。", sources:["bench","safety"]
  },
  "シーテッドレッグプレス": {
    target:"大腿四頭筋・臀部・ハムストリングス", setup:"足裏全体をプレートにつけ、膝がつま先と同じ方向に動く幅で足を置く。",
    form:"かかともプレートにつけたまま押す。腰とお尻がシートに接した状態でゆっくり戻す。",
    caution:"膝を勢いよくロックしない。膝が内側に入る・腰やお尻が浮くほど深く戻すのは避ける。", sources:["leg"]
  },
  "レッグエクステンション": {
    target:"大腿四頭筋", setup:"膝の位置をマシンの回転軸に合わせ、すねの下部にパッドを当てる。",
    form:"太ももをシートにつけ、膝をゆっくり伸ばして戻す。",
    caution:"勢いで蹴り上げない。膝を過伸展させず、膝に痛みがある場合は中止。", sources:["machine","ace"]
  },
  "レッグカール": {
    target:"ハムストリングス", setup:"膝の回転軸を合わせ、下腿パッドの位置を確認。うつ伏せ型なら腰が安定するよう体を置く。",
    form:"太ももを安定させ、膝を曲げてかかとを引き寄せる。戻りもゆっくり。",
    caution:"腰を反らせて引き上げない。パッド位置や開始角度を無理に設定しない。", sources:["machine","ace"]
  },
  "シーテッドレッグカール": {
    target:"ハムストリングス", setup:"膝を回転軸に合わせ、太ももを押さえるパッドを固定。下腿パッドは説明板に従う。",
    form:"背中と太ももを安定させ、膝を曲げる。戻すときも負荷を制御。",
    caution:"体を後ろへ反らせて引かない。足首や膝に痛みが出る位置を避ける。", sources:["machine","ace"]
  },
  "アブダクション": {
    target:"中臀筋などお尻の外側", setup:"外側へ開く設定を確認。無理なく座れる開始幅に調整。",
    form:"骨盤を安定させ、脚を外側へゆっくり広げて戻す。",
    caution:"反動で一気に広げたり、骨盤をずらしたりしない。股関節に詰まりや痛みが出る範囲は避ける。", sources:["gymna","general"]
  },
  "アダクション": {
    target:"内転筋群（内もも）", setup:"内側へ閉じる設定を確認。股関節が無理なく開く開始位置に調整。",
    form:"骨盤と上体を安定させ、内ももでゆっくり脚を閉じて戻す。",
    caution:"開脚幅を競わない。反動で閉じたり、股関節・鼠径部に痛みが出る範囲まで広げたりしない。", sources:["gymna","general"]
  },
  "アブドミナル": {
    target:"腹直筋", setup:"肩・胸パッドや足の固定位置を合わせ、軽い負荷から始める。",
    form:"息を吐きながら肋骨を骨盤へ近づけるように丸める。ゆっくり戻す。",
    caution:"首を腕で引っぱらない。勢いをつけたり、腰を反らせすぎたりしない。", sources:["curl"]
  },
  "ロータリートーソ": {
    target:"腹斜筋など体幹", setup:"座席やパッドを調整し、機械が動かす側（上体または骨盤）を確認。",
    form:"可動側をゆっくり回し、反対側を安定させる。左右とも楽に制御できる範囲で。",
    caution:"重い負荷で勢いよくひねらない。腰を無理に回さず、痛みを感じたら中止。", sources:["gymna","general"]
  },
  "腹筋ベンチ": {
    target:"腹直筋", setup:"足の固定と傾斜を確かめ、最初は浅い角度から。",
    form:"首は自然な位置に保ち、腹筋を使って肩付近から上体を丸める。戻りもゆっくり。",
    caution:"頭を手で引かない。反動で起き上がらず、腰や首が痛い動きを避ける。", sources:["general","ace"]
  },
  "サイクル": {
    target:"心肺・脚", setup:"ペダルが一番下でも膝が軽く曲がる位置に座席を調整。足を安定して載せる。",
    form:"肩に力を入れすぎず、一定のペースで漕ぐ。軽い抵抗から調整する。",
    caution:"膝が伸び切る・腰が左右に揺れる設定は避ける。めまい・胸痛・強い息苦しさがあれば中止。", sources:["bike"]
  },
  "階段": {
    target:"心肺・臀部・脚", setup:"手すりで体を支え、開始・停止ボタンと非常停止の位置を確認。",
    form:"遅い速度から始め、足元を確認しながら一段ずつ安定して登る。",
    caution:"手すりに全体重を預けたり、歩幅を無理に広げたりしない。完全に停止してから降りる。", sources:["stairs"]
  }
};
const GENERIC_GUIDE = {
  target:"", setup:"機器の説明と安全装置を確認し、座席やパッドを自分に合わせる。",
  form:"軽めから始め、自然な姿勢と制御できる動作を保つ。",
  caution:"反動、無理な可動域、息を止め続ける動きは避ける。不明点はジムのスタッフに確認。", sources:[]
};
