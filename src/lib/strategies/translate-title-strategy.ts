import { effect, inject, Injector, Service } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy, Router } from '@angular/router';
import { TraducteurCoreService } from '../services/TraducteurCoreService';
import { TranslationKey } from '../tokens/auto-complete-key';

@Service()
export class TranslateTitleStrategy extends TitleStrategy
{
    private title = inject(Title);
    private injector = inject(Injector);
    private dernierSnapshot?: RouterStateSnapshot;

    constructor() 
    {
        super();

        // Réagit au changement de langue pour mettre à jour le titre de l'onglet actif !
        effect(() => 
        {
            const translateServ = this.injector.get(TraducteurCoreService);
            translateServ.langueActuelle();

            const router = this.injector.get(Router, null, { optional: true });
            const snapshot = this.dernierSnapshot ?? router?.routerState?.snapshot;
            if (snapshot) 
            {
                this.updateTitle(snapshot);
            }
        });
    }

    override updateTitle(snapshot: RouterStateSnapshot): void 
    {
        this.dernierSnapshot = snapshot;
        const titleKey = this.buildTitle(snapshot);
        
        if (titleKey) 
        {
            // Traduit la clé passée dans la route
            const translateServ = this.injector.get(TraducteurCoreService);
            const translatedTitle = translateServ.instant(titleKey as TranslationKey);
            this.title.setTitle(translatedTitle);
        }
    }
}