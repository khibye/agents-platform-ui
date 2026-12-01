import {useLayoutEffect} from 'react';

function desiredHeight(writer){
  const measure=writer.cloneNode(false);
  measure.removeAttribute('id');
  measure.setAttribute('aria-hidden','true');
  measure.tabIndex=-1;
  measure.value=writer.value;
  Object.assign(measure.style,{
    position:'absolute',visibility:'hidden',pointerEvents:'none',
    width:writer.offsetWidth+'px',height:'0',minHeight:'0',maxHeight:'none'
  });
  writer.parentNode.appendChild(measure);
  const style=getComputedStyle(writer);
  const ideal=Math.max(parseFloat(style.minHeight),measure.scrollHeight);
  measure.style.height=ideal+'px';
  measure.style.maxHeight=style.maxHeight;
  const height=measure.getBoundingClientRect().height;
  measure.remove();
  return height;
}

export function useComposerSize(writer,feed,text,context){
  useLayoutEffect(()=>{
    const editor=writer.current,pane=feed.current;
    if(!editor||!pane)return;
    let frame,lastWidth;
    const viewport=window.visualViewport;
    function resize(){
      cancelAnimationFrame(frame);
      const from=editor.getBoundingClientRect().height,to=desiredHeight(editor);
      if(Math.abs(to-from)<0.5)return;
      const start=performance.now();
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      function step(now){
        const progress=reduced?1:Math.max(0,Math.min(1,(now-start)/190));
        const gap=pane.scrollHeight-pane.clientHeight-pane.scrollTop;
        editor.style.height=(to+(from-to)*(1-progress)**3)+'px';
        pane.scrollTop=pane.scrollHeight-pane.clientHeight-gap;
        if(progress<1)frame=requestAnimationFrame(step);
      }
      step(start);
    }
    function checkWidth(){
      if(lastWidth===editor.clientWidth)return;
      lastWidth=editor.clientWidth;
      resize();
    }
    checkWidth();
    const observer=new ResizeObserver(checkWidth);
    observer.observe(editor);
    window.addEventListener('resize',resize);
    viewport?.addEventListener('resize',resize);
    return ()=>{
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize',resize);
      viewport?.removeEventListener('resize',resize);
    };
  },[writer,feed,text,context]);
}
