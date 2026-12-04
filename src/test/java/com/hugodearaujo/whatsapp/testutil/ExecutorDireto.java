package com.hugodearaujo.whatsapp.testutil;

import java.util.Collections;
import java.util.List;
import java.util.concurrent.AbstractExecutorService;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.TimeUnit;

/** Executor que roda a tarefa na hora, para os testes não dependerem de virtual threads. */
public final class ExecutorDireto {

    private ExecutorDireto() {
    }

    public static ExecutorService novo() {
        return new AbstractExecutorService() {
            private volatile boolean encerrado;

            @Override
            public void shutdown() {
                encerrado = true;
            }

            @Override
            public List<Runnable> shutdownNow() {
                encerrado = true;
                return Collections.emptyList();
            }

            @Override
            public boolean isShutdown() {
                return encerrado;
            }

            @Override
            public boolean isTerminated() {
                return encerrado;
            }

            @Override
            public boolean awaitTermination(long timeout, TimeUnit unit) {
                return true;
            }

            @Override
            public void execute(Runnable command) {
                command.run();
            }
        };
    }
}
