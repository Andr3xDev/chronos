import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { LanguageService } from '../i18n/language.service';
import { ToastService } from '../ui/toast/toast.service';
import { BlockStyleApi } from './block-style-api';
import { DEFAULT_BLOCK_SETTINGS } from './block-style-defaults';
import { BlockSettings } from './block-style.model';
import { BlockStyleStore } from './block-style-store';

describe('BlockStyleStore', () => {
  let store: BlockStyleStore;
  let load: Subject<BlockSettings>;
  let puts: Subject<BlockSettings>[];
  const save = vi.fn();
  const show = vi.fn();

  beforeEach(() => {
    load = new Subject<BlockSettings>();
    puts = [];
    save.mockReset().mockImplementation(() => {
      const put = new Subject<BlockSettings>();
      puts.push(put);
      return put;
    });
    show.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: BlockStyleApi, useValue: { get: () => load, save } },
        { provide: ToastService, useValue: { show } },
        { provide: LanguageService, useValue: { t: (key: string) => key } },
      ],
    });
    store = TestBed.inject(BlockStyleStore);
  });

  const loaded = () => load.next(DEFAULT_BLOCK_SETTINGS);

  it('sends two quick edits as two PUTs in order, the last one carrying both', () => {
    loaded();
    store.setTypeName('EVENT', 'Focus');
    store.setTypeColor('EVENT', 'category-pink');
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0].eventTypes.EVENT).toEqual({
      color: 'neutral',
      customName: 'Focus',
    });

    puts[0].next(save.mock.calls[0][0]);
    expect(save).toHaveBeenCalledTimes(2);
    puts[1].next(save.mock.calls[1][0]);

    expect(store.settings().eventTypes.EVENT).toEqual({
      color: 'category-pink',
      customName: 'Focus',
    });
  });

  it('reverts to the saved document and warns once when a save fails', () => {
    loaded();
    store.setTypeColor('EVENT', 'category-pink');
    puts[0].error(new Error('down'));

    expect(store.settings()).toEqual(DEFAULT_BLOCK_SETTINGS);
    expect(show).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ tone: 'danger' }));
  });

  it('sends nothing for an edit that changes nothing', () => {
    loaded();
    store.setTypeColor('EVENT', 'neutral');
    expect(save).not.toHaveBeenCalled();
    expect(show).not.toHaveBeenCalled();
  });

  it('ignores edits while loading and after a failed load', () => {
    store.setTypeColor('EVENT', 'category-pink');
    load.error(new Error('down'));
    expect(store.status()).toBe('ERROR');
    store.setTypeColor('EVENT', 'category-pink');

    expect(save).not.toHaveBeenCalled();
    expect(store.settings()).toEqual(DEFAULT_BLOCK_SETTINGS);
  });
});
