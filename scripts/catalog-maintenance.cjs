/* Read-only catalog reporting and staged price-only maintenance. Node 20+. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {products,metadata,stage,make}=new Function(read('products.js')+'\n'+read('catalog-schema.js')+'\nreturn {products,metadata:IPC_METADATA,stage:stageCatalogPrices,make:createCatalogMetadata}')();
const args=process.argv.slice(2),command=args[0]||'report';
function output(data){process.stdout.write(JSON.stringify(data,null,2)+'\n')}
try{
 if(command==='report'&&args.length<=1){output(metadata.report())}
 else if(command==='stage-prices'&&(args.length===2||args.length===4&&args[2]==='--out')){
  const changes=JSON.parse(fs.readFileSync(args[1],'utf8')),candidate=stage(products,changes);make(candidate);
  const diff=candidate.flatMap((p,i)=>p===products[i]?[]:[{id:p.id,before:products[i].price,after:p.price,source:p.priceSource,checkedAt:p.priceVerified,note:p.priceEvidence}]);
  if(args.length===4){const dest=path.resolve(args[3]);if(path.basename(dest)!=='products.candidate.js')throw Error('Output must be named products.candidate.js');fs.writeFileSync(dest,'/* Staged catalog candidate — manual review required. */\nconst products='+JSON.stringify(candidate,null,2)+';\n',{flag:'wx'})}
  output({mode:args.length===4?'candidate-written':'dry-run',changes:diff,warning:'No official source fetched. Human review required. Canonical products.js unchanged.'});
 }else throw Error('Usage: node scripts/catalog-maintenance.cjs report | stage-prices PATCH.json [--out products.candidate.js]');
}catch(e){console.error(e.message);process.exitCode=1}
