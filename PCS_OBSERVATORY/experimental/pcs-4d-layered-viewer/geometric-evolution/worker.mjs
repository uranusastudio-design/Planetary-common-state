import {runExperiment} from './engine.mjs';
self.addEventListener('message',event=>{
  const {id,experiment}=event.data||{};
  try{self.postMessage({id,result:runExperiment(experiment)});}
  catch(error){self.postMessage({id,error:{code:error.code||'COMPUTATION_ERROR',message:error.message}});}
});
