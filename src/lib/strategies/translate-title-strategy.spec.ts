import { ApplicationInitStatus, Component, Service } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { provideTranslation } from '../provider';
import { TranslationService } from '../services/TranslationService';
import { TranslationDictionary } from '../tokens/translation';
import { TranslationLoader } from '../tokens/translation-loader';
import { TranslateTitleStrategy } from './translate-title-strategy';

@Component({
    template: '',
})
class DummyComponent {}

@Service()
class FakeTranslationLoader implements TranslationLoader
{
    private readonly dictionaries: Record<string, TranslationDictionary> = {
        fr: {
            HOME: {
                TITLE: 'Accueil',
            },
        },
        en: {
            HOME: {
                TITLE: 'Home',
            },
        },
    };

    async getTranslation(lang: string): Promise<TranslationDictionary>
    {
        return this.dictionaries[lang] ?? {};
    }
}

describe('TranslateTitleStrategy', () =>
{
    it('should initialize without NG0200 circular dependency when provideRouter([]) and provideTranslation are registered', async () =>
    {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                provideTranslation(
                    { defaultLang: 'fr', persist: false },
                    { loader: FakeTranslationLoader }
                ),
                { provide: TitleStrategy, useClass: TranslateTitleStrategy },
            ],
        });

        await TestBed.inject(ApplicationInitStatus).donePromise;

        const router = TestBed.inject(Router);
        const titleStrategy = TestBed.inject(TitleStrategy);
        const translationService = TestBed.inject(TranslationService);

        expect(router).toBeTruthy();
        expect(titleStrategy).toBeInstanceOf(TranslateTitleStrategy);
        expect(translationService.currentLang()).toBe('fr');
    });

    it('should translate route title and update it when language changes', async () =>
    {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    {
                        path: 'home',
                        component: DummyComponent,
                        title: 'HOME.TITLE',
                    },
                ]),
                provideTranslation(
                    { defaultLang: 'fr', persist: false },
                    { loader: FakeTranslationLoader }
                ),
                { provide: TitleStrategy, useClass: TranslateTitleStrategy },
            ],
        });

        await TestBed.inject(ApplicationInitStatus).donePromise;

        const router = TestBed.inject(Router);
        const title = TestBed.inject(Title);
        const translationService = TestBed.inject(TranslationService);

        await router.navigateByUrl('/home');
        TestBed.tick();

        expect(title.getTitle()).toBe('Accueil');

        await translationService.use('en');
        TestBed.tick();

        expect(title.getTitle()).toBe('Home');
    });

    it('should apply route title as-is without translating when data.titleIgnore is true', async () =>
    {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    {
                        path: 'raw',
                        component: DummyComponent,
                        title: 'HOME.TITLE',
                        data: { titleIgnore: true },
                    },
                    {
                        path: 'parent',
                        children: [
                            {
                                path: 'child',
                                component: DummyComponent,
                                title: 'Mon Titre Brut',
                                data: { titleIgnore: true },
                            },
                        ],
                    },
                ]),
                provideTranslation(
                    { defaultLang: 'fr', persist: false },
                    { loader: FakeTranslationLoader }
                ),
                { provide: TitleStrategy, useClass: TranslateTitleStrategy },
            ],
        });

        await TestBed.inject(ApplicationInitStatus).donePromise;

        const router = TestBed.inject(Router);
        const title = TestBed.inject(Title);
        const translationService = TestBed.inject(TranslationService);

        await router.navigateByUrl('/raw');
        TestBed.tick();

        expect(title.getTitle()).toBe('HOME.TITLE');

        await translationService.use('en');
        TestBed.tick();

        expect(title.getTitle()).toBe('HOME.TITLE');

        await router.navigateByUrl('/parent/child');
        TestBed.tick();

        expect(title.getTitle()).toBe('Mon Titre Brut');
    });
});
