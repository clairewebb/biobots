# Biobots

**[biobots.tech](https://biobots.tech)**: an interactive model of the bioelectric code.

By Claire Isabel Webb.

---

## What are biobots?

Agential biology is a nascent field that taps into life’s inherent properties and then harnesses the power of AI to compute, design, and build active synthetic morphologies.

Computationally designed organisms were only invented in 2020, and possess the power to transform fields such as human health, climate remediation, and bioengineering. Xenobots are the first example of agential material, more generally known as biobots — biological robots. In principle, any cell could be used to make biobots.

In the very recent past, we reserved characteristics such as intelligence, agency, and purpose for whole organisms, if not solely for humans. Breakthroughs by the Levin Lab and the Bongard Lab have demonstrated that these properties operate all the way down to the cellular level — and that they can be manipulated. Scientists exploit morphogenesis — the process by which cell groups build or repair a complex organism — by literally reshaping cells at different points in their early development, programming biobots to perform goal-directed tasks.

Agential biology is not only a new way of doing science; it ushers in novel philosophical orientations about life itself.

## What are xenobots?

Xenobots are agential materials derived from frog cells.

In early 2020, Joshua Bongard (University of Vermont) and Michael Levin (Allen Discovery Center at Tufts University) were among the lead authors of a paper showcasing a remarkable achievement: the world’s first computer-designed organism [1]. The *New York Times* called them “a new class of living robotics” [5]. The scientists named the xenobots after the frog species from which they are derived, *Xenopus laevis*.

Xenobots are living, swimming, self-powered biological robots less than a millimeter across — evolved by artificial intelligence and engineered with computational design tools. Xenobots replicate, repair themselves, and affect their environments. They are part of a new class of biology that exploits life’s incredible capabilities — collective intelligence, cellular memory, and independent drive — that we call agential materials.

### 2020: Evolutionary algorithm [1]
An evolutionary algorithm searched millions of body plans in simulation against a stated goal. The best were built by hand from *Xenopus laevis* skin and cardiac cells. Under a millimeter across, powered by their own embryonic yolk for about a week before biodegrading, the first xenobots walked, pushed particles into piles, worked in groups, and healed themselves after being cut. The achievement was the pipeline: a repeatable path from a specified behavior to a living thing that performs it.

### 2021: Self-assembly, swarms, and memory [2]
The second generation was grown rather than sculpted. Stem cells self-assembled into spheroids, grew their own cilia, and swam on them. They navigated narrow capillary tubes, swept larger particle piles as a swarm than any bot could alone, closed most of a full-length laceration within five minutes, and lived up to ten days on embryonic stores. The team also gave them a memory — an engineered protein that switches from green to red under 390-nanometer light — so a bot returns carrying a record of where it has been.

### 2021: Self-replication [3]
Placed in a dish of loose stem cells, xenobots gathered those cells into piles that matured into new xenobots, which did the same. An AI search found a C-shaped body plan that sustained this across generations. It is a form of reproduction not seen in any other organism.

### 2023: Anthrobots [4]
Biobots built from adult human tracheal cells, no genetic modification, 30 to 500 micrometers across, surviving 45 to 60 days. Clustered into “superbots” and laid across a scratch in a sheet of human neurons, they induced regrowth across the gap. Nothing grew where they had not touched. Xenobots proved the method; anthrobots proved the substrate is not particular.

### Since then
Neurobots: biobots grown with neuronal precursor cells, giving them a nervous system [7, 8]. Anthrobot cells turn out to be biologically younger than the adult cells they came from [9].

---

## The bioelectric worm

**[biobots.tech](https://biobots.tech)** is an interactive model of the bioelectric code: cut a flatworm, change how its cells talk, and watch what grows back.

- **Cut.** Place one or two cuts on a planarian and choose a piece to follow.
- **Bathe.** Plain water, octanol (which blocks gap junctions), or a depolarizing bath, for the first three hours.
- **Regenerate.** Watch membrane voltage settle across the piece. A wound end that settles depolarized grows a head; one that settles hyperpolarized grows a tail.
- **Cut again.** The regenerated worm keeps its pattern memory: two-headed worms stay two-headed in plain water, as in Durant et al. 2017 [10].
- **Run 100.** See the odds. The model is tuned so that octanol gives about 30% two-headed worms, as published [10].

### The eye
After Pai et al. 2012 [14]: paint voltage onto a frog embryo. Its two native eye fields are hyperpolarized patches; depolarize one and its eye fails to form; hyperpolarize a patch elsewhere — even on the gut — and an extra eye grows there. In the model, a connected patch that settles strongly hyperpolarized becomes an eye; outside the head a patch has to be larger (a modelling choice for lower competence there).

### How the model works
Each cell holds a voltage with two stable states (hyperpolarized and depolarized) and shares it with its neighbours through gap junctions. A cut depolarizes the wound. Re-establishing the head-to-tail gradient across a piece needs gap-junction communication; blocking it leaves each wound end to decide on its own, with noise. The regenerated worm stores its gradient as a pattern memory that the next cut reads.

This is a simplified teaching model built on published mechanisms, in the spirit of the Levin lab’s open-source simulator, BETSE [13]. It is not a reproduction of the lab’s measurements, and it is not affiliated with the Levin Lab or Tufts University.

Files: `engine.js` (the worm model, plain JavaScript, no dependencies), `app.js` (the worm interface), `eye.js` (the embryo experiment), `index.html`. To run locally: `python3 -m http.server 8000`, then open `http://localhost:8000`.

---

## Citations

1. Kriegman, S., Blackiston, D., Levin, M., & Bongard, J. (2020). A scalable pipeline for designing reconfigurable organisms. *PNAS*, 117(4), 1853–1859. https://doi.org/10.1073/pnas.1910837117
2. Blackiston, D., Lederer, E., Kriegman, S., Garnier, S., Bongard, J., & Levin, M. (2021). A cellular platform for the development of synthetic living machines. *Science Robotics*, 6(52), eabf1571. https://doi.org/10.1126/scirobotics.abf1571
3. Kriegman, S., Blackiston, D., Levin, M., & Bongard, J. (2021). Kinematic self-replication in reconfigurable organisms. *PNAS*, 118(49), e2112672118. https://doi.org/10.1073/pnas.2112672118
4. Gumuskaya, G., et al. (2024). Motile living biobots self-construct from adult human somatic progenitor seed cells. *Advanced Science*, 2303575. https://doi.org/10.1002/advs.202303575
5. Sokol, J. (2020, April 3). Meet the xenobots, virtual creatures brought to life. *The New York Times*. https://www.nytimes.com/2020/04/03/science/xenobots-robots-frogs-xenopus.html
6. Profile of Michael Levin. *New York* magazine, Intelligencer. https://nymag.com/intelligencer/article/biologist-michael-levin-minds.html
7. Wyss Institute. Toward autonomous self-organizing biological robots with a nervous system. https://wyss.harvard.edu/news/toward-autonomous-self-organizing-biological-robots-with-a-nervous-system/
8. *IEEE Spectrum*. Neurobots: living robots with a nervous system. https://spectrum.ieee.org/neurobot-living-robot-nervous-system
9. Tufts University. A reset on the cellular aging clock. https://solutions.tufts.edu/reset-cellular-aging-clock
10. Durant, F., Morokuma, J., Fields, C., Williams, K., Adams, D. S., & Levin, M. (2017). Long-term, stochastic editing of regenerative anatomy via targeting endogenous bioelectric gradients. *Biophysical Journal*, 112(10), 2231–2243. https://doi.org/10.1016/j.bpj.2017.04.011
11. Durant, F., Bischof, J., Fields, C., Morokuma, J., LaPalme, J., Hoi, A., & Levin, M. (2019). The role of early bioelectric signals in the regeneration of planarian anterior/posterior polarity. *Biophysical Journal*, 116(5), 948–961. https://doi.org/10.1016/j.bpj.2019.01.029
12. Levin, M., & Martyniuk, C. J. (2018). The bioelectric code: An ancient computational medium for dynamic control of growth and form. *BioSystems*. https://pmc.ncbi.nlm.nih.gov/articles/PMC10464596
13. Pietak, A., & Levin, M. (2016). Exploring instructive physiological signaling with the Bioelectric Tissue Simulation Engine. *Frontiers in Bioengineering and Biotechnology*, 4, 55. https://doi.org/10.3389/fbioe.2016.00055
14. Pai, V. P., Aw, S., Shomrat, T., Lemire, J. M., & Levin, M. (2012). Transmembrane voltage potential controls embryonic eye patterning in *Xenopus laevis*. *Development*, 139(2), 313–323. https://doi.org/10.1242/dev.073759
15. Chernet, B. T., & Levin, M. (2013). Transmembrane voltage potential is an essential cellular parameter for the detection and control of tumor development in a *Xenopus* model. *Disease Models & Mechanisms*, 6(3), 595–607. https://doi.org/10.1242/dmm.010835


---

## Licence

Code: MIT (see `LICENSE`). Text, images and films are not covered by the code licence; all rights remain with their owners.
