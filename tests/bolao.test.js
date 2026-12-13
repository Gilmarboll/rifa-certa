const fs=require('fs');
const vm=require('vm');
const assert=require('assert');

const source=fs.readFileSync(require.resolve('../server.js'),'utf8');
const start=source.indexOf('function validBolaoPicks');
const end=source.indexOf('function findReservation');
assert(start>=0&&end>start,'Funções do bolão não encontradas em server.js');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(source.slice(start,end)+';this.logic={validBolaoPicks,scoreBolaoTicket,bolaoDashboard,bolaoKingCarry};',sandbox);
const {validBolaoPicks,scoreBolaoTicket,bolaoDashboard}=sandbox.logic;

assert.strictEqual(validBolaoPicks([1,1,1,2,3,4,5,6,7,8]),null,'Deve bloquear terceira repetição');
assert.deepStrictEqual(Array.from(validBolaoPicks([1,1,2,3,4,5,6,7,8,9])),[1,1,2,3,4,5,6,7,8,9]);

const bolao={id:'b2',price:10,drawTimes:['11:20','14:20'],results:[
  {time:'11:20',groups:[5,5,2,3,4]},{time:'14:20',groups:[7,8,9,10,11]}
],percentages:{seller:10,main:35,first:15,zero:10,king:10,house:20},createdAt:'2026-02-02'};
const tickets=[
  {id:'t1',bolaoId:'b2',name:'Amanda',seller:'Gilmar',picks:[5,5,2,3,4,12,13,14,15,16],king:5},
  {id:'t2',bolaoId:'b2',name:'João',seller:'Maria',picks:[7,8,9,10,11,12,13,14,15,16],king:7},
  {id:'t3',bolaoId:'b2',name:'Ana',seller:'Gilmar',picks:[17,18,19,20,21,22,23,24,25,1],king:17}
];
assert.strictEqual(scoreBolaoTicket(tickets[0],bolao).firstScore,5,'Deve contar repetição duas vezes');
assert.strictEqual(scoreBolaoTicket(tickets[0],bolao).kingWinner,true,'Deve reconhecer Rei da Selva');

const prior={id:'b1',price:10,drawTimes:['11:20'],results:[{time:'11:20',groups:[1,2,3,4,5]}],
  percentages:{seller:10,main:35,first:15,zero:10,king:10,house:20},createdAt:'2026-01-01'};
const db={boloes:[prior,bolao],bolaoTickets:[
  {id:'old',bolaoId:'b1',picks:[6,7,8,9,10,11,12,13,14,15],king:6},...tickets
]};
const dashboard=bolaoDashboard(db,bolao);
assert.strictEqual(dashboard.sellerSummary.find(item=>item.name==='Gilmar').commission,2);
assert.strictEqual(dashboard.kingCarry,1,'Deve acumular o Rei da Selva anterior');
assert(dashboard.winners.zero.some(item=>item.id==='t3'),'Deve reconhecer zero ponto ao terminar');

console.log('✓ Regras do bolão verificadas com sucesso.');