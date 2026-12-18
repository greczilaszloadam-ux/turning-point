type Sample={second:number; difference:number};

// Both the chart and the detector use this signal. The timeline keeps the original net worths.
export function goldCurve(samples:readonly Sample[]):Sample[]{
  const sorted=[...samples].sort((a,b)=>a.second-b.second);
  return sorted.map(({second,difference},i)=>{
    const a=sorted[i-1]?.difference??difference;
    const c=sorted[i+1]?.difference??difference;
    const median=Math.max(Math.min(a,c),Math.min(Math.max(a,c),difference));
    return {second,difference:median};
  });
}
