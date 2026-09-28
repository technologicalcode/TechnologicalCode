import { afterNextRender, Component, DestroyRef, effect, inject } from '@angular/core';
import { FooterComponent } from '../layout/footer/footer';
import { HeaderComponent } from '../layout/header/header';
import { IntroSplashComponent } from './intro/intro';
import { HomeFlow } from './home-flow';
import { IntroState } from './intro/intro-state';
import { HeroSectionComponent } from './sections/hero/hero';
import { KeyCompetenciesSectionComponent } from './sections/key-competencies/key-competencies-section';
import { Menu3dSectionComponent } from './sections/menu-3d/menu-3d';
import { Ropa3dSectionComponent } from './sections/ropa-3d/ropa-3d';
import { FinalCtaSectionComponent } from './sections/final-cta/final-cta';
import { GanchoSectionComponent } from './sections/gancho/gancho';
import { ManifestoSectionComponent } from './sections/manifesto/manifesto';
import { PortfolioSectionComponent } from './sections/portfolio/portfolio';
import { HomeProjectsSectionComponent } from './sections/home-projects/home-projects';
import { PricingSectionComponent } from './sections/pricing/pricing';
import { WhyUsSectionComponent } from './sections/why-us/why-us';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    IntroSplashComponent,
    HeaderComponent,
    HeroSectionComponent,
    KeyCompetenciesSectionComponent,
    Menu3dSectionComponent,
    Ropa3dSectionComponent,
    PortfolioSectionComponent,
    ManifestoSectionComponent,
    WhyUsSectionComponent,
    PricingSectionComponent,
    HomeProjectsSectionComponent,
    GanchoSectionComponent,
    FinalCtaSectionComponent,
    FooterComponent,
  ],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
  protected readonly flow = inject(HomeFlow);
  private readonly intro = inject(IntroState);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => this.flow.attach());
    this.destroyRef.onDestroy(() => this.flow.detach());

    effect(() => {
      if (this.intro.finished()) {
        this.flow.enable();
      }
    });
  }
}
