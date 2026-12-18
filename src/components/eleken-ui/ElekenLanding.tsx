import { Header } from './Header';
import { motion } from 'framer-motion';
import { pageTransition } from './animations/variants';
import {
  Hero,
  TrustBar,
  MetricsStrip,
  Problems,
  TeamCards,
  ServiceCards,
  CaseStudies,
  YearsSection,
  AIProcess,
  DevHandoff,
  WorkWithUs,
  Testimonials,
  Blog,
  SubscriptionCTA,
  FAQ,
  Footer,
} from './sections';

export function ElekenLanding() {
  return (
    <div className="bg-white text-[#0A0A0A] antialiased">
      <Header />

      <motion.div
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={pageTransition}
        transition={{ duration: 0.4 }}
        className="relative"
      >
        <Hero
        onBookCall={() => {
          // placeholder action
        }}
        onPortfolio={() => {
          // placeholder action
        }}
      />
      <TrustBar />
      <MetricsStrip />
      <Problems
        onAudit={() => {
          // placeholder action
        }}
      />
      <TeamCards />
      <ServiceCards />
      <CaseStudies />
      <YearsSection
        onPortfolio={() => {
          // placeholder action
        }}
      />
      <AIProcess />
      <DevHandoff />
      <WorkWithUs />
      <Testimonials />
      <Blog />
      <SubscriptionCTA
        onBook={() => {
          // placeholder action
        }}
      />
      <FAQ />
      <Footer />
      </motion.div>
    </div>
  );
}

export default ElekenLanding;
