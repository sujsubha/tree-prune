package com.treeprune.image;

import java.io.IOException;
import java.io.InputStream;

import org.springframework.core.io.Resource;

/**
 * Photo storage abstraction. The MVP uses the local filesystem (a Docker volume);
 * an S3 implementation can be dropped in for AWS without touching callers.
 */
public interface StorageService {
    void put(String key, InputStream data) throws IOException;

    Resource get(String key);

    void delete(String key) throws IOException;
}
