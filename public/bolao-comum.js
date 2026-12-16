const groupNames=['Avestruz','Águia','Burro','Borboleta','Cachorro','Cabra','Carneiro','Camelo','Cobra','Coelho','Cavalo','Elefante','Galo','Gato','Jacaré','Leão','Macaco','Porco','Pavão','Peru','Touro','Tigre','Urso','Veado','Vaca'];
const groupIcons=['🐦','🦅','🐴','🦋','🐶','🐐','🐏','🐫','🐍','🐇','🐎','🐘','🐓','🐈','🐊','🦁','🐒','🐖','🦚','🦃','🐂','🐅','🐻','🦌','🐄'];

function kingLabel(value){
  const n=Number(value);
  if(!Number.isInteger(n)||n<1||n>groupNames.length) return '';
  return `<span class="king-label"><span aria-hidden="true">👑</span> Rei da Selva: <strong>${String(n).padStart(2,'0')} · ${groupNames[n-1]}</strong></span>`;
}

function contestLabel(value){
  const n=Number(value);
  if(!Number.isSafeInteger(n)||n<1) return '';
  return `<span class="contest-label">Concurso ${String(n).padStart(3,'0')}</span>`;
}
