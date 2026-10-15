import React, { useEffect, useState } from "react";
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { useScroll, useSpring } from "motion/react";

interface ScrollLottieProps {
  sectionHeights?: number[]; // Relative heights of sections (e.g. [1, 1, 4, 0.8])
}

export const ScrollLottie = ({ sectionHeights = [1] }: ScrollLottieProps) => {
  const [dotLottie, setDotLottie] = useState<any>(null);
  
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 50,
    damping: 20,
    restDelta: 0.001
  });

  // Callback to capture the lottie instance once it loads
  const dotLottieRefCallback = (dotLottieInstance: any) => {
    setDotLottie(dotLottieInstance);
  };

  // Interpolate between keyframes
  const interpolate = (value: number, input: number[], output: number[]) => {
    // Find the range 'value' is currently in
    const index = input.findIndex((v, i) => value >= v && value <= (input[i + 1] || 101));
    
    if (index === -1) {
      if (value < input[0]) return output[0];
      return output[output.length - 1];
    }
    
    const minInput = input[index];
    const maxInput = input[index + 1] || minInput;
    const minOutput = output[index];
    const maxOutput = output[index + 1] || minOutput;
    
    // Percentage of progress through this specific segment
    const percent = (value - minInput) / (maxInput - minInput);
    
    // Map to output range
    return minOutput + (percent * (maxOutput - minOutput));
  };

  useEffect(() => {
    const unsubscribe = smoothProgress.on("change", (latest) => {
      if (dotLottie) {
        const totalFrames = dotLottie.totalFrames || 100;
        
        // Calculate scroll checkpoints based on section heights
        const totalHeight = sectionHeights.reduce((a, b) => a + b, 0);
        let currentHeight = 0;
        const scrollCheckpoints = [0];
        
        // Generate checkpoints based on physical scroll position
        sectionHeights.forEach(h => {
          currentHeight += h;
          scrollCheckpoints.push(currentHeight / totalHeight);
        });

        // Generate animation keyframes evenly distributed across sections
        const sectionCount = sectionHeights.length;
        const animationKeyframes = Array.from({ length: sectionCount + 1 }, (_, i) => (i / sectionCount) * 100);

        const targetPercentage = interpolate(latest, scrollCheckpoints, animationKeyframes);
        const targetFrame = (targetPercentage / 100) * totalFrames;
        
        dotLottie.setFrame(targetFrame);
      }
    });
    return () => unsubscribe();
  }, [smoothProgress, dotLottie, sectionHeights]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none mix-blend-screen opacity-50">
      <div className="w-full h-full relative">
        <DotLottieReact
          src="https://lottie.host/5224a71c-cf48-4a86-89ba-05a8e25b448f/NhDxyg7D8P.lottie"
          loop={false}
          autoplay={false}
          dotLottieRefCallback={dotLottieRefCallback}
          segment={[0, 100]} 
          renderConfig={{
             autoResize: true,
             devicePixelRatio: 1.5,
             backgroundColor: 'transparent'
          }}
          className="w-full h-full object-cover invert" 
        />
      </div>
    </div>
  );
};
