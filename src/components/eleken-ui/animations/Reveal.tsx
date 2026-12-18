import { motion, AnimatePresence } from 'framer-motion';
import { useInView } from './useInView';
import { fadeInUp, fadeIn, scaleIn } from './variants';

type RevealProps = {
  children: React.ReactNode;
  variant?: 'fadeInUp' | 'fadeIn' | 'scaleIn';
  delay?: number;
  once?: boolean;
};

export function Reveal({
  children,
  variant = 'fadeInUp',
  delay = 0,
  once = true,
}: RevealProps) {
  const variants = { fadeInUp, fadeIn, scaleIn };
  const [ref, isInView] = useInView({ threshold: 0.12 });

  const show = once ? isInView : true;

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={show ? 'visible' : 'hidden'}
      exit="hidden"
      variants={variants[variant]}
      transition={{ duration: 0.6, delay }}
      className="relative"
    >
      <AnimatePresence mode="wait">
        {show && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{children}</motion.div>}
      </AnimatePresence>
    </motion.div>
  );
}

export function RevealList({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const [ref, isInView] = useInView({ threshold: 0.12 });

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: { staggerChildren: 0.08, delayChildren: delay },
        },
      }}
    >
      {children}
    </motion.div>
  );
}
