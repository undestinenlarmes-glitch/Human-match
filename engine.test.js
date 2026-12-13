// Tests du moteur de HUMAN MATCH : node tests/engine.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

// 1) syntaxe du script complet
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new Function(script); // lève une erreur si syntaxe invalide
console.log('OK  syntaxe JS du fichier complet');

// 2) moteur isolé
const code=html.split('/*ENGINE_START*/')[1].split('/*ENGINE_END*/')[0];
const {Engine,EVOLVE,COLS,ROWS}=new Function(code+';return {Engine,EVOLVE,COLS,ROWS,mkPiece}')();
const mk=new Function(code+';return mkPiece')();

function seeded(seed){let s=seed;return()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296;};}
let pass=0;const ok=(n)=>{pass++;console.log('OK  '+n);};

// grille de base sans aucun alignement : motif (r*3+c*2)%6 -> pas de 3 identiques voisins
function base(e){
  e.g=[];
  for(let r=0;r<ROWS;r++){e.g[r]=[];for(let c=0;c<COLS;c++)e.g[r][c]=mk((r*2+c*3+Math.floor(r/2))%6);}
  return e;
}
function put(e,r,c,t,s){e.g[r][c]=mk(t,s);}

// --- init : pas d'alignement, au moins un coup, toutes cases remplies
for(let seed=1;seed<=200;seed++){
  const e=new Engine(6,seeded(seed));e.init();
  assert.strictEqual(e.find().length,0,'init sans alignement seed '+seed);
  assert.ok(e.hasMoves(),'init avec coup possible');
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)assert.ok(e.g[r][c]&&e.g[r][c].t>=0&&e.g[r][c].t<6);
}
ok('init : 200 grilles sans alignement, avec coups, remplies');

// base valide
{const e=base(new Engine(6,seeded(5)));assert.strictEqual(e.find().length,0);ok('grille de test sans alignement');}

// --- horizontal 3 par échange
{
  const e=base(new Engine(6,seeded(7)));
  // ligne 0 : on veut [X X _ X] avec la case (1,2) = X : échanger (0,2)<->(1,2)
  put(e,0,0,0);put(e,0,1,0);put(e,0,2,3);put(e,0,3,4);put(e,1,2,0);put(e,1,1,5);put(e,1,3,5);
  const res=e.trySwap([0,2],[1,2]);
  assert.ok(res.valid);assert.ok(res.steps.length>=1);
  assert.ok(res.steps[0].points>=30);assert.strictEqual(res.steps[0].chain,1);
  assert.strictEqual(res.steps[0].cleared.length,3);
  ok('alignement horizontal de 3 détecté et scoré (>=30)');
}
// --- vertical 3
{
  const e=base(new Engine(6,seeded(8)));
  put(e,0,0,2);put(e,1,0,2);put(e,2,0,4);put(e,2,1,2);put(e,3,0,1);put(e,3,1,5);
  const res=e.trySwap([2,0],[2,1]);
  assert.ok(res.valid);assert.strictEqual(res.steps[0].cleared.length,3);assert.ok(res.steps[0].points>=30);
  ok('alignement vertical de 3 détecté');
}
// --- échange sans combinaison annulé
{
  const e=base(new Engine(6,seeded(9)));
  const before=JSON.stringify(e.snapshot());
  let found=null;
  outer:for(let r=0;r<ROWS;r++)for(let c=0;c<COLS-1;c++){
    const p=e.g[r][c],q=e.g[r][c+1];e.g[r][c]=q;e.g[r][c+1]=p;
    const f=e.find().length>0;e.g[r][c]=p;e.g[r][c+1]=q;
    if(!f){found=[r,c];break outer;}
  }
  const res=e.trySwap(found,[found[0],found[1]+1]);
  assert.strictEqual(res.valid,false);
  assert.strictEqual(JSON.stringify(e.snapshot()),before);
  ok('échange sans combinaison refusé et grille restaurée');
}
// --- 4 alignés : 60 pts + bonus éclair
{
  const e=base(new Engine(6,seeded(10)));
  put(e,0,0,1);put(e,0,1,1);put(e,0,2,5);put(e,0,3,1);put(e,1,2,1);put(e,0,4,3);put(e,1,1,4);put(e,1,3,4);
  const res=e.trySwap([0,2],[1,2]);
  assert.ok(res.valid);
  const st=res.steps[0];
  assert.ok(st.points>=60,'60 pts, obtenu '+st.points);
  assert.strictEqual(st.created.length,1);
  assert.ok(['h','v'].includes(st.created[0].kind));
  assert.strictEqual(st.cleared.length,3);   // 4 alignés, 1 devient bonus
  ok('4 alignés : 60 pts + bonus éclair créé');
}
// --- 5 alignés : 100 pts + arc-en-ciel
{
  const e=base(new Engine(6,seeded(11)));
  put(e,0,0,2);put(e,0,1,2);put(e,0,2,5);put(e,0,3,2);put(e,0,4,2);put(e,1,2,2);put(e,1,1,4);put(e,1,3,4);
  const res=e.trySwap([0,2],[1,2]);
  assert.ok(res.valid);
  const st=res.steps[0];
  assert.ok(st.points>=100);
  assert.strictEqual(st.created[0].kind,'rainbow');
  ok('5 alignés : 100 pts + super bonus arc-en-ciel');
}
// --- combinaison multiple (T) : deux groupes scorés ensemble
{
  const e=base(new Engine(6,seeded(12)));
  // T : ligne 2 cols 0-2 = type 3 et colonne 1 lignes 2-4 = type 3, case (2,1) commune ; pièce manquante en (2,2) amenée de (3,2)
  put(e,2,0,3);put(e,2,1,3);put(e,2,2,5);put(e,3,1,3);put(e,4,1,3);put(e,3,2,3);put(e,1,2,4);
  const res=e.trySwap([2,2],[3,2]);
  assert.ok(res.valid);
  assert.ok(res.steps[0].points>=60,'deux groupes de 3 => >=60, obtenu '+res.steps[0].points);
  assert.ok(res.steps[0].cleared.length>=5);
  ok('combinaisons multiples (T) calculées');
}
// --- gravité : plus de trous, ids conservés pour les pièces qui tombent
{
  const e=base(new Engine(6,seeded(13)));
  put(e,5,3,0);put(e,5,4,0);put(e,5,5,3);put(e,6,5,0);
  const keep=e.g[4][3].id;
  const res=e.trySwap([5,5],[6,5]);
  assert.ok(res.valid);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)assert.ok(e.g[r][c]);
  const last=res.steps[res.steps.length-1].after;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)assert.ok(last[r][c]);
  // la pièce qui était au-dessus de la ligne effacée est tombée d'une ligne
  assert.strictEqual(res.steps[0].after[5][3].id,keep);
  ok('gravité : pièces tombent, grille toujours pleine');
}
// --- réaction en chaîne : multiplicateur
{
  let found=false;
  for(let seed=1;seed<=300&&!found;seed++){
    const e=new Engine(4,seeded(seed));e.init();
    for(let r=0;r<ROWS&&!found;r++)for(let c=0;c<COLS&&!found;c++){
      for(const [dr,dc] of [[0,1],[1,0]]){
        if(!(r+dr<ROWS&&c+dc<COLS))continue;
        const snap=JSON.stringify(e.snapshot());
        const res=e.trySwap([r,c],[r+dr,c+dc]);
        if(res.valid&&res.steps.length>=2&&res.steps[1].chain===2){
          const s1=res.steps[0],s2=res.steps[1];
          assert.ok(s2.points%2===0&&s2.points>=60,'chaîne x2');
          found=true;break;
        }
      }
    }
  }
  assert.ok(found,'une chaîne x2 trouvée');
  ok('réaction en chaîne automatique avec multiplicateur ×2');
}
// --- Évolution : fusion
{
  const e=base(new Engine(6,seeded(14)));
  put(e,3,3,0,'evo');put(e,3,4,0);
  const res=e.trySwap([3,4],[3,3]);
  assert.ok(res.valid&&res.merged);
  assert.strictEqual(res.steps[0].evolved.t,1);
  assert.strictEqual(res.steps[0].cleared.length,1);
  assert.ok(res.steps[0].points===50);
  // Les 4 règles d'évolution
  assert.deepStrictEqual(EVOLVE,{0:1,1:5,2:3,3:4});
  ok('évolution : enfant+enfant -> garçon (fusion en une pièce, +50)');
  for(const [from,to] of [[1,5],[2,3],[3,4]]){
    const e2=base(new Engine(6,seeded(20+from)));
    put(e2,3,3,from,'evo');put(e2,3,4,from);
    const r2=e2.trySwap([3,4],[3,3]);
    assert.ok(r2.merged);assert.strictEqual(r2.steps[0].evolved.t,to);
  }
  ok('évolutions garçon->vieux, fille->femme, femme->vieille');
}
// --- pas de fusion sans badge, pas pour les âgés
{
  const e=base(new Engine(6,seeded(30)));
  put(e,3,3,4,'evo');put(e,3,4,4);
  const res=e.trySwap([3,4],[3,3]);
  assert.ok(!res.merged);
  ok('personnages âgés ne fusionnent pas');
}
{
  const e=base(new Engine(6,seeded(31)));
  e.g[3][3]=mk(1);e.g[3][4]=mk(1);
  // sans badge : un trio normal ne se transforme PAS en fusion
  const before=e.snapshot();
  const res=e.trySwap([3,3],[3,4]);
  assert.ok(!res.valid||!res.merged);
  ok('sans badge ✨ : aucune fusion automatique');
}
// --- badge : placeEvoBadge choisit une paire identique évoluable
{
  const e=base(new Engine(6,seeded(32)));
  put(e,6,6,2);put(e,6,7,2);
  const b=e.placeEvoBadge();
  assert.ok(b);const p=e.g[b.r][b.c];
  assert.strictEqual(p.s,'evo');assert.ok(EVOLVE[p.t]!==undefined);
  ok('placeEvoBadge place ✨ sur une paire identique évoluable');
}
// --- arc-en-ciel : efface tous les personnages du type voisin
{
  const e=base(new Engine(6,seeded(33)));
  e.g[3][3]=mk(-1,'rainbow');
  const t=e.g[3][4].t;let count=0;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(e.g[r][c].t===t)count++;
  const res=e.trySwap([3,3],[3,4]);
  assert.ok(res.valid);
  assert.strictEqual(res.steps[0].cleared.length,count+1);
  ok('arc-en-ciel efface tous les personnages du type touché');
}
// --- éclair : efface la ligne / colonne
{
  const e=base(new Engine(6,seeded(34)));
  e.g[3][3].s='h';
  const res=e.trySwap([3,3],[3,4]);
  assert.ok(res.valid);
  assert.ok(res.steps[0].cleared.length>=COLS);
  ok('bonus éclair efface toute la ligne');
}
// --- marteau
{
  const e=base(new Engine(6,seeded(35)));
  const res=e.hammer([4,4]);
  assert.ok(res.valid);assert.strictEqual(res.steps[0].cleared.length,1);
  ok('marteau retire un personnage');
}
// --- mélange : pas d'alignement, coups possibles
{
  const e=new Engine(6,seeded(36));e.init();e.shuffle();
  assert.strictEqual(e.find().length,0);assert.ok(e.hasMoves());
  ok('mélange valide (sans alignement, avec coups)');
}
// --- simulation longue : 3000 coups aléatoires sans blocage ni erreur
{
  const e=new Engine(6,seeded(99));e.init();
  let moves=0,evos=0,specials=0;
  for(let i=0;i<3000;i++){
    if(!e.hasMoves())e.shuffle();
    if(i%7===0)e.placeEvoBadge();
    let done=false;
    for(let t=0;t<200&&!done;t++){
      const r=Math.floor(e.rand()*ROWS),c=Math.floor(e.rand()*COLS);
      const [dr,dc]=e.rand()<.5?[0,1]:[1,0];
      if(r+dr>=ROWS||c+dc>=COLS)continue;
      const res=e.trySwap([r,c],[r+dr,c+dc]);
      if(res.valid){done=true;moves++;if(res.merged)evos++;res.steps.forEach(s=>{specials+=s.created.length;});}
    }
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)assert.ok(e.g[r][c],'case vide');
    assert.strictEqual(e.find().length,0,'alignement résiduel après résolution');
  }
  console.log(`    (${moves} coups, ${evos} évolutions, ${specials} bonus créés)`);
  ok('simulation 3000 coups : jamais de case vide ni d\'alignement résiduel');
}
console.log('\n'+pass+' groupes de tests réussis');
