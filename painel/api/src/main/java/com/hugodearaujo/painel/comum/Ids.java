package com.hugodearaujo.painel.comum;

import java.util.UUID;

public final class Ids {

    /** Linhas de demonstração (db/02_demo_seed.sql) usam ids com este prefixo. */
    public static final String PREFIXO_DEMO = "dddddddd-";

    private Ids() {
    }

    public static boolean demo(UUID id) {
        return id != null && id.toString().startsWith(PREFIXO_DEMO);
    }
}
