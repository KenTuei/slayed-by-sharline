package com.slayedbysharline.backend.operations.service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.operations.api.OperationsIssueRequest;
import com.slayedbysharline.backend.operations.domain.OperationsIssue;
import com.slayedbysharline.backend.operations.domain.OperationsIssueEvent;
import com.slayedbysharline.backend.operations.persistence.OperationsIssueEventRepository;
import com.slayedbysharline.backend.operations.persistence.OperationsIssueRepository;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

@Service
public class OperationsIssueService {
 private final OperationsIssueRepository issues;
 private final OperationsIssueEventRepository events;
 private final CustomerOrderRepository orders;
 private final UserAccountRepository users;
 public OperationsIssueService(OperationsIssueRepository issues,OperationsIssueEventRepository events,CustomerOrderRepository orders,UserAccountRepository users){this.issues=issues;this.events=events;this.orders=orders;this.users=users;}
 public record IssueView(UUID id,String orderReference,String title,String details,String status,String createdBy,String resolvedBy,Instant createdAt,Instant updatedAt){}
 public record IssueEventView(UUID id,String title,String orderReference,String action,String staffName,Instant changedAt){}
 @Transactional(readOnly=true) public List<IssueView> list(){return issues.findAllByOrderByUpdatedAtDesc().stream().map(this::view).toList();}
 @Transactional(readOnly=true) public List<IssueEventView> history(){return events.findTop100ByOrderByChangedAtDesc().stream().map(e->new IssueEventView(e.getId(),e.getIssue().getTitle(),e.getIssue().getOrder()==null?null:e.getIssue().getOrder().getOrderReference(),e.getAction(),e.getActor().getEmail(),e.getChangedAt())).toList();}
 @Transactional public IssueView create(UUID actorId,OperationsIssueRequest request){UserAccount actor=actor(actorId);CustomerOrder order=request.orderReference()==null||request.orderReference().isBlank()?null:orders.findByOrderReferenceForUpdate(request.orderReference().trim()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Order not found."));OperationsIssue saved=issues.save(new OperationsIssue(order,request.title().trim(),request.details().trim(),actor));events.save(new OperationsIssueEvent(saved,"CREATED",actor));return view(saved);}
 @Transactional public IssueView resolve(UUID actorId,UUID id,boolean resolved){UserAccount actor=actor(actorId);OperationsIssue issue=issues.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Issue not found."));boolean wasOpen="OPEN".equals(issue.getStatus());if(resolved&&wasOpen){issue.resolve(actor);events.save(new OperationsIssueEvent(issue,"RESOLVED",actor));}else if(!resolved&&!wasOpen){issue.reopen();events.save(new OperationsIssueEvent(issue,"REOPENED",actor));}return view(issue);}
 private UserAccount actor(UUID id){return users.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Staff account not found."));}
 private IssueView view(OperationsIssue i){return new IssueView(i.getId(),i.getOrder()==null?null:i.getOrder().getOrderReference(),i.getTitle(),i.getDetails(),i.getStatus(),i.getCreatedBy().getEmail(),i.getResolvedBy()==null?null:i.getResolvedBy().getEmail(),i.getCreatedAt(),i.getUpdatedAt());}
}
